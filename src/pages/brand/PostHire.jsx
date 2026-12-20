import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { uploadMedia } from '../../lib/upload';
import {
  formatBDT, INDUSTRIES, INDUSTRY_LABELS, PLATFORMS, PLATFORM_LABELS, VIDEO_LENGTHS, VIDEO_LENGTH_LABELS,
  CONTENT_TYPES, CONTENT_TYPE_LABELS, NICHES, nicheLabel, DIVISIONS, LANGUAGES, platformList,
} from '../../lib/format';
import { errorText, isPlanLimit } from '../../lib/hire';
import { Alert, BusyLabel, PlatformIcon } from '../../components/ui';
import { Icon } from '../../components/icons';

const STEPS = ['Title and industry', 'Platforms and videos', 'Creator fit', 'Budget and dates', 'Description', 'Review and deposit'];
const HEADINGS = ['Name your post and pick an industry', 'Where do you need the videos?', 'Who would be a good fit?', 'Set a fixed budget', 'Describe the job', 'Review and deposit'];
const DRAFT_KEY = 'ih-hire-draft';
const DAY = 24 * 3600 * 1000;
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

const EMPTY = {
  title: '', industry: '', platforms: [], videoCount: 1, videoLength: '15_30s', contentType: '',
  fit: { niches: [], minFollowers: '', languages: [], division: '' },
  price: '', slots: 1, applyBy: isoDay(Date.now() + 7 * DAY), deliverBy: isoDay(Date.now() + 21 * DAY),
  description: '', attachments: [], agree: false,
};

function loadDraft() {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}'), agree: false };
  } catch {
    return EMPTY;
  }
}

/** Checks each step before moving on. Returns an error message or null. */
function stepError(step, f) {
  if (step === 0) {
    if (f.title.trim().length < 5) return 'Give the post a title of at least 5 characters.';
    if (!f.industry) return 'Pick an industry.';
  }
  if (step === 1) {
    if (!f.platforms.length) return 'Pick at least one platform.';
    if (!(f.videoCount >= 1 && f.videoCount <= 20)) return 'Videos per creator must be between 1 and 20.';
  }
  if (step === 3) {
    if (!(Number(f.price) >= 500)) return 'The price per creator must be at least ৳500.';
    if (!(f.slots >= 1 && f.slots <= 20)) return 'You can hire between 1 and 20 creators.';
    const apply = new Date(f.applyBy).getTime();
    const deliver = new Date(f.deliverBy).getTime();
    if (!(apply > Date.now())) return 'Applications must close after today.';
    if (!(deliver >= apply + DAY)) return 'The delivery date must be at least a day after applications close.';
  }
  if (step === 4 && f.description.trim().length < 30) return 'Describe the job in at least 30 characters.';
  if (step === 5 && !f.agree) return 'Agree to the hiring terms to post.';
  return null;
}

export default function PostHire() {
  const [step, setStep] = useState(0);
  const [f, setF] = useState(loadDraft);
  const [error, setError] = useState(null);
  const [planLimit, setPlanLimit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(null);
  const plans = useQuery({ queryKey: ['plans'], queryFn: () => api('/plans') });

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...f, agree: false }));
  }, [f]);

  const set = (patch) => setF((old) => ({ ...old, ...patch }));
  const setFit = (patch) => setF((old) => ({ ...old, fit: { ...old.fit, ...patch } }));
  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const feePct = plans.data?.fees?.brandFeePct ?? 10;
  const money = useMemo(() => {
    const price = Number(f.price) || 0;
    const fee = Math.round((price * feePct) / 100);
    return { price, fee, budget: price * f.slots, fees: fee * f.slots, deposit: (price + fee) * f.slots };
  }, [f.price, f.slots, feePct]);

  function next() {
    const err = stepError(step, f);
    setError(err);
    if (!err) setStep((s) => Math.min(5, s + 1));
  }

  async function addFile(file) {
    if (!file) return;
    setUploading(0);
    try {
      const up = await uploadMedia(file, 'hirepost-file', setUploading);
      const mediaType = up.resourceType === 'video' ? 'video' : up.resourceType === 'image' ? 'image' : 'raw';
      set({ attachments: [...f.attachments, { url: up.url, publicId: up.publicId, mediaType, name: file.name }].slice(0, 5) });
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(null);
    }
  }

  async function submit() {
    for (let s = 0; s < 6; s += 1) {
      const err = stepError(s, f);
      if (err) { setStep(s); setError(err); return; }
    }
    setBusy(true);
    setError(null);
    try {
      const body = {
        title: f.title.trim(), industry: f.industry, platforms: f.platforms, videoCount: Number(f.videoCount), videoLength: f.videoLength,
        ...(f.contentType && { contentType: f.contentType }),
        fit: {
          niches: f.fit.niches, languages: f.fit.languages,
          ...(f.fit.minFollowers && { minFollowers: Number(f.fit.minFollowers) }),
          ...(f.fit.division && { division: f.fit.division }),
        },
        description: f.description.trim(), attachments: f.attachments, price: Number(f.price), slots: Number(f.slots),
        applyBy: new Date(`${f.applyBy}T23:59:00`).toISOString(), deliverBy: new Date(`${f.deliverBy}T23:59:00`).toISOString(),
      };
      const { post } = await api('/hire-posts', { method: 'POST', body });
      localStorage.removeItem(DRAFT_KEY);
      const { redirectUrl } = await api(`/hire-posts/${post._id}/pay`, { method: 'POST' });
      window.location.assign(redirectUrl);
    } catch (err) {
      setBusy(false);
      if (isPlanLimit(err)) { setPlanLimit(true); setError(err.message); return; }
      if (err?.details?.code === 'profile_required') { setError(<>{err.message} <Link to="/brand/profile" className="font-semibold underline">Open Company profile</Link></>); return; }
      if (err.details?.some?.((d) => d.found)) setStep(err.details.some((d) => d.path === 'title') ? 0 : 4);
      setError(errorText(err));
    }
  }

  const chip = (on) => `min-h-11 rounded-full border px-4 text-sm font-semibold transition duration-200 active:scale-[0.97] ${on ? 'border-brand bg-brand text-on-brand' : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-2'}`;
  const box = (on) => `flex min-h-[3.25rem] cursor-pointer items-center gap-3 rounded-xl border px-4 font-semibold transition duration-200 ${on ? 'border-brand bg-brand-soft ring-1 ring-brand' : 'border-line hover:border-line-strong hover:bg-surface-2'}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/brand/hire-posts" className="group inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" className="h-4 w-4 transition-transform motion-safe:group-hover:-translate-x-0.5" />My hire posts</Link>
        <span className="inline-flex items-center gap-1.5 text-sm text-muted"><Icon name="check" className="h-4 w-4" />Draft saved on this device</span>
      </div>
      <div key={step} className="animate-rise">
        <p className="text-sm font-semibold text-brand-fg">Step {step + 1} of 6</p>
        <h1 className="mt-1 text-h1 font-bold">{HEADINGS[step]}</h1>
      </div>
      <ol aria-label="Steps" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-col gap-2">
            <span className="h-1.5 overflow-hidden rounded-full bg-surface-3"><span className={`block h-full origin-left rounded-full bg-brand transition-transform duration-500 ease-out-expo ${i <= step ? 'scale-x-100' : 'scale-x-0'}`} /></span>
            <button type="button" aria-current={i === step ? 'step' : undefined} disabled={i > step} onClick={() => { if (i < step) { setStep(i); setError(null); } }}
              className={`min-h-11 text-left text-xs font-semibold transition-colors ${i === step ? 'text-ink' : i < step ? 'text-muted hover:text-ink' : 'text-subtle'}`}>{s}</button>
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]">
        <form className="card flex min-w-0 flex-col gap-5 p-[clamp(1.25rem,4vw,1.75rem)]" onSubmit={(e) => { e.preventDefault(); if (step < 5) next(); else submit(); }} noValidate>
          {step === 0 && (
            <>
              <div>
                <label htmlFor="title" className="label">Post title</label>
                <input id="title" className="input" maxLength={120} value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="For example Eid collection try-on reels" />
                <p className="mt-1.5 text-sm text-muted">Say what you need in a few words. Creators see this first.</p>
              </div>
              <fieldset>
                <legend className="label">Industry</legend>
                <div className="flex flex-wrap gap-2">
                  {INDUSTRIES.map((i) => <button key={i} type="button" aria-pressed={f.industry === i} className={chip(f.industry === i)} onClick={() => set({ industry: i })}>{INDUSTRY_LABELS[i]}</button>)}
                </div>
              </fieldset>
            </>
          )}

          {step === 1 && (
            <>
              <fieldset>
                <legend className="label">Where will the videos be posted?</legend>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,10.5rem),1fr))] gap-2.5">
                  {PLATFORMS.map((p) => (
                    <label key={p} className={box(f.platforms.includes(p))}>
                      <input type="checkbox" className="accent-brand" checked={f.platforms.includes(p)} onChange={() => set({ platforms: toggle(f.platforms, p) })} /><PlatformIcon platform={p} decorative className="h-5 w-5" />{PLATFORM_LABELS[p]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="vc" className="label">Videos per creator</label>
                  <input id="vc" type="number" min={1} max={20} className="input" value={f.videoCount} onChange={(e) => set({ videoCount: Number(e.target.value) })} />
                </div>
                <div>
                  <label htmlFor="vl" className="label">Length of each video</label>
                  <select id="vl" className="input" value={f.videoLength} onChange={(e) => set({ videoLength: e.target.value })}>
                    {VIDEO_LENGTHS.map((v) => <option key={v} value={v}>{VIDEO_LENGTH_LABELS[v]}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="ct" className="label">Content type (optional)</label>
                <select id="ct" className="input" value={f.contentType} onChange={(e) => set({ contentType: e.target.value })}>
                  <option value="">Any</option>
                  {CONTENT_TYPES.map((c) => <option key={c} value={c}>{CONTENT_TYPE_LABELS[c]}</option>)}
                </select>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-sm text-muted">Optional. These help you sort applicants. They don't stop anyone applying.</p>
              <fieldset>
                <legend className="label">Creator niches</legend>
                <div className="flex flex-wrap gap-2">
                  {NICHES.map((n) => <button key={n} type="button" aria-pressed={f.fit.niches.includes(n)} className={chip(f.fit.niches.includes(n))} onClick={() => setFit({ niches: toggle(f.fit.niches, n).slice(0, 5) })}>{nicheLabel(n)}</button>)}
                </div>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="mf" className="label">Minimum followers</label>
                  <select id="mf" className="input" value={f.fit.minFollowers} onChange={(e) => setFit({ minFollowers: e.target.value })}>
                    <option value="">Any</option><option value="10000">10K+</option><option value="100000">100K+</option><option value="1000000">1M+</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="dv" className="label">Division</label>
                  <select id="dv" className="input" value={f.fit.division} onChange={(e) => setFit({ division: e.target.value })}>
                    <option value="">All of Bangladesh</option>
                    {DIVISIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <fieldset>
                  <legend className="label">Languages</legend>
                  <div className="flex flex-wrap gap-3">
                    {LANGUAGES.slice(0, 2).map((l) => (
                      <label key={l} className="flex min-h-11 items-center gap-2 text-[0.9375rem]"><input type="checkbox" className="accent-brand" checked={f.fit.languages.includes(l)} onChange={() => setFit({ languages: toggle(f.fit.languages, l) })} /> {l}</label>
                    ))}
                  </div>
                </fieldset>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="price" className="label">Fixed price per creator (৳)</label>
                  <input id="price" type="number" min={500} step={100} className="input" value={f.price} onChange={(e) => set({ price: e.target.value })} placeholder="5000" />
                </div>
                <div>
                  <label htmlFor="slots" className="label">Creators to hire</label>
                  <input id="slots" type="number" min={1} max={20} className="input" value={f.slots} onChange={(e) => set({ slots: Number(e.target.value) })} />
                </div>
                <div>
                  <label htmlFor="ab" className="label">Applications close</label>
                  <input id="ab" type="date" className="input" value={f.applyBy} min={isoDay(Date.now() + DAY)} onChange={(e) => set({ applyBy: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="db" className="label">Videos delivered by</label>
                  <input id="db" type="date" className="input" value={f.deliverBy} onChange={(e) => set({ deliverBy: e.target.value })} />
                </div>
              </div>
              <Alert kind="info">Fixed price only. You deposit the whole budget when you post. Each creator is paid only after you approve their videos, and places you don’t fill are refunded when the post closes.</Alert>
            </>
          )}

          {step === 4 && (
            <>
              <div>
                <label htmlFor="desc" className="label">Describe what you need</label>
                <textarea id="desc" rows={8} maxLength={5000} className="input" value={f.description} onChange={(e) => set({ description: e.target.value })}
                  placeholder="What to show, key messages, what to avoid, whether you'll send a product." />
                <p className="mt-1.5 text-sm text-muted">Don't add phone numbers, emails or links. Creators message you through InfluencerHub.</p>
              </div>
              <div>
                <label htmlFor="file" className="label">Reference files (optional, up to 5)</label>
                <input id="file" type="file" className="input py-2.5 file:mr-3 file:rounded-full file:border-0 file:bg-brand-soft file:px-3 file:py-1.5 file:font-semibold file:text-brand-fg" disabled={uploading != null || f.attachments.length >= 5} onChange={(e) => { addFile(e.target.files?.[0]); e.target.value = ''; }} />
                {uploading != null && <p className="mt-1.5 text-sm text-muted" role="status">Uploading {uploading}%</p>}
                {f.attachments.length > 0 && (
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {f.attachments.map((a) => (
                      <li key={a.publicId} className="flex animate-rise items-center justify-between gap-3 rounded-lg bg-surface-2 px-3 py-1 text-sm">
                        <span className="flex min-w-0 items-center gap-2"><Icon name="file" className="h-4 w-4 text-muted" /><span className="truncate">{a.name}</span></span>
                        <button type="button" className="btn-danger-ghost min-h-11 px-3" onClick={() => set({ attachments: f.attachments.filter((x) => x.publicId !== a.publicId) })}>Remove</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}

          {step === 5 && (
            <>
              <div className="flex flex-col gap-2.5">
                <span className="text-xs font-semibold text-muted">How creators will see it</span>
                <h2 className="font-display text-h2 font-bold break-words">{f.title}</h2>
                <div className="flex flex-wrap gap-2">
                  <span className="chip bg-brand-tint text-brand-fg">{INDUSTRY_LABELS[f.industry]}</span>
                  <span className="chip bg-surface-2 text-ink-2">{platformList(f.platforms)}</span>
                  <span className="chip bg-surface-2 text-ink-2">{f.videoCount} video{f.videoCount > 1 ? 's' : ''} · {VIDEO_LENGTH_LABELS[f.videoLength]}</span>
                  <span className="chip bg-surface-2 text-ink-2">{f.slots} creator{f.slots > 1 ? 's' : ''}</span>
                </div>
                <p className="leading-relaxed break-words whitespace-pre-line text-ink-2">{f.description}</p>
              </div>
              <label className="flex min-h-11 items-center gap-2.5 text-[0.9375rem]">
                <input type="checkbox" className="accent-brand" checked={f.agree} onChange={(e) => set({ agree: e.target.checked })} />
                <span>I agree to the <Link to="/terms" className="link" target="_blank">hiring terms</Link> and the <Link to="/refund-policy" className="link" target="_blank">refund policy</Link></span>
              </label>
            </>
          )}

          {error && <Alert>{error}{planLimit && <> <Link to="/brand/billing">See plans</Link></>}</Alert>}

          <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-5">
            <button type="button" className="btn-outline" disabled={step === 0 || busy} onClick={() => { setStep((s) => s - 1); setError(null); }}><Icon name="arrowLeft" />Back</button>
            <button type="submit" className="btn-primary min-h-12" disabled={busy || uploading != null}>
              <BusyLabel busy={busy} busyText="Opening payment…">{step === 5 ? `Post and deposit ${formatBDT(money.deposit)}` : <>Next<Icon name="arrowRight" /></>}</BusyLabel>
            </button>
          </div>
        </form>

        <aside aria-label="Summary" className="on-dark flex min-w-0 flex-col gap-3 rounded-2xl bg-sidebar p-[clamp(1.25rem,4vw,1.5rem)] text-white lg:sticky lg:top-6">
          <h2 className="text-h3 font-bold">Your hire post</h2>
          <Row k="Industry" v={INDUSTRY_LABELS[f.industry] || 'Not set'} />
          <Row k="Platforms" v={platformList(f.platforms) || 'Not set'} />
          <Row k="Videos" v={`${f.videoCount} × ${(VIDEO_LENGTH_LABELS[f.videoLength] || '').toLowerCase()}`} />
          <Row k="Creators" v={money.price ? `${f.slots} × ${formatBDT(money.price)}` : `${f.slots}, price not set`} />
          <hr className="my-1 border-sidebar-line" />
          <Row k="Budget" v={formatBDT(money.budget)} plain />
          <Row k={`Service fee (${feePct}%)`} v={formatBDT(money.fees)} plain />
          <div className="mt-1 flex items-baseline justify-between gap-3"><span className="font-semibold">Deposit now</span><span className="font-display text-h2 font-extrabold tabular-nums">{formatBDT(money.deposit)}</span></div>
          <p className="flex items-start gap-2 text-xs leading-relaxed text-sidebar-text"><Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" />Held safely until you approve each creator’s videos. Places you don’t fill are refunded when the post closes.</p>
        </aside>
      </div>
    </div>
  );
}

function Row({ k, v, plain }) {
  return <div className="flex justify-between gap-3 text-sm"><span className="text-sidebar-text">{k}</span><span className={`text-right break-words tabular-nums ${plain ? '' : 'font-semibold'}`}>{v}</span></div>;
}
