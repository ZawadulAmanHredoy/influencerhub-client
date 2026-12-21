import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { DIVISIONS, LANGUAGES, NICHES, PLATFORMS, PLATFORM_LABELS, nicheLabel } from '../../lib/format';
import { Alert, BusyLabel, ErrorState, Field, PageHeader, PageSkeleton, apiErrors } from '../../components/ui';
import ImageUpload from '../../components/ImageUpload';
import ConnectedAccounts from '../../components/ConnectedAccounts';
import { useCreatorData, useRefreshCreator } from './useCreatorData';

const emptySocial = { platform: 'tiktok', handle: '', url: '', followers: '' };

function toForm(p) {
  return {
    displayName: p.displayName || '',
    headline: p.headline || '',
    bio: p.bio || '',
    avatarUrl: p.avatarUrl || null,
    coverUrl: p.coverUrl || null,
    division: p.division || '',
    city: p.city || '',
    languages: p.languages || [],
    niches: p.niches || [],
    // Connected accounts are managed by ConnectedAccounts; the form holds the self-reported ones.
    socials: (p.socials || []).filter((s) => !s.verified).map((s) => ({ platform: s.platform, handle: s.handle, url: s.url || '', followers: String(s.followers ?? '') })),
  };
}

// The fields each setup step saves, so one step never overwrites the other.
const SECTION_KEYS = {
  about: ['displayName', 'headline', 'bio', 'avatarUrl', 'coverUrl', 'division', 'city', 'languages', 'niches'],
  socials: ['socials'],
};

/** section: 'about' or 'socials' shows just that part, as a step of the setup flow; onSaved moves it on. */
export default function EditProfile({ section, onSaved }) {
  const { data, isPending, isError, refetch } = useCreatorData();
  const refresh = useRefreshCreator();
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);
  const [errs, setErrs] = useState({});
  // Which form row each submitted social account came from (empty rows are dropped before saving).
  const sentRows = useRef([]);

  useEffect(() => {
    if (!data || form) return;
    const next = toForm(data.profile);
    if (section === 'socials' && !next.socials.length && !data.profile.socials?.some((s) => s.verified)) next.socials = [{ ...emptySocial }];
    setForm(next);
  }, [data, form, section]);

  // Links such as /creator/profile#socials arrive before the form exists, so scroll once it renders.
  const { hash } = useLocation();
  const ready = Boolean(form);
  useEffect(() => { if (ready && hash) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [ready, hash]);

  const save = useMutation({
    mutationFn: (body) => api('/creator/profile', { method: 'PATCH', body }),
    onSuccess: async () => {
      setErrs({});
      setMsg({ kind: 'success', text: 'Saved.' });
      await refresh();
      onSaved?.();
    },
    onError: (err) => {
      const { fields, message } = apiErrors(err, ['displayName', 'headline', 'bio', 'division', 'city', 'niches', 'languages', 'socials', 'avatarUrl', 'coverUrl']);
      // Point social account errors at the row the person sees.
      const mapped = {};
      Object.entries(fields).forEach(([path, m]) => {
        const hit = path.match(/^socials\.(\d+)\.(\w+)/);
        mapped[hit ? `socials.${sentRows.current[Number(hit[1])] ?? hit[1]}.${hit[2]}` : path.split('.')[0]] = m;
      });
      setErrs(mapped);
      setMsg({ kind: 'error', text: message });
    },
  });

  if (isError && !data) return <ErrorState title="Could not load your profile" onRetry={refetch} />;
  if (isPending || !form) return <PageSkeleton shape="form" />;
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (k, v, max) => setForm((f) => {
    const has = f[k].includes(v);
    if (!has && f[k].length >= max) return f;
    return { ...f, [k]: has ? f[k].filter((x) => x !== v) : [...f[k], v] };
  });
  const setSocial = (i, k, v) => set('socials', form.socials.map((s, j) => (j === i ? { ...s, [k]: v } : s)));

  function submit(e) {
    e.preventDefault();
    setMsg(null);
    setErrs({});
    // Setup needs these to move on; the full page lets them be saved a bit at a time.
    if (section === 'about' && (!form.bio.trim() || !form.niches.length)) {
      setErrs({ ...(!form.bio.trim() && { bio: 'Write a short bio.' }), ...(!form.niches.length && { niches: 'Choose at least one category.' }) });
      return;
    }
    if (section === 'socials' && !form.socials.some((s) => s.handle.trim()) && !data.profile.socials?.some((s) => s.verified)) {
      setMsg({ kind: 'error', text: 'Connect or add at least one social account.' });
      return;
    }
    sentRows.current = form.socials.map((x, i) => (x.handle.trim() ? i : -1)).filter((i) => i >= 0);
    const body = {
      ...form,
      division: form.division || undefined,
      socials: form.socials.filter((s) => s.handle.trim()).map((s) => ({
        platform: s.platform, handle: s.handle.trim().replace(/^@/, ''), url: s.url.trim(), followers: Number(s.followers) || 0,
      })),
    };
    save.mutate(section ? Object.fromEntries(SECTION_KEYS[section].map((k) => [k, body[k]])) : body);
  }

  const se = (i, k) => errs[`socials.${i}.${k}`];
  const box = (gap) => `flex flex-col ${gap} ${section ? '' : 'card p-[clamp(1.125rem,3vw,1.5rem)]'}`;

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      {!section && <PageHeader title="My profile" description="This is what brands see on your public profile." />}

      {section !== 'socials' && <section className={box('gap-5')} aria-label="About you">
        {!section && <h2 className="text-h3 font-bold">About you</h2>}
        {/* Photo, then the cover at full width, so each one's Edit, Change and Remove fit on one row. */}
        <div className="flex flex-col gap-5">
          <ImageUpload kind="avatar" label="Profile photo" shape="round" value={form.avatarUrl} onChange={(v) => set('avatarUrl', v)} fieldError={errs.avatarUrl} />
          <ImageUpload kind="cover" label="Cover image" value={form.coverUrl} onChange={(v) => set('coverUrl', v)} fieldError={errs.coverUrl} />
        </div>
        <Field label="Display name" id="displayName" error={errs.displayName}>
          <input id="displayName" required minLength={2} maxLength={80} className="input" value={form.displayName} onChange={(e) => set('displayName', e.target.value)} />
        </Field>
        <Field label="Headline" id="headline" hint="One line brands see first, e.g. Food reviewer from Chattogram." error={errs.headline}>
          <input id="headline" maxLength={120} className="input" value={form.headline} onChange={(e) => set('headline', e.target.value)} />
        </Field>
        <Field label="Bio" id="bio" hint={`${form.bio.length}/2000`} error={errs.bio}>
          <textarea id="bio" rows={5} maxLength={2000} className="input" value={form.bio} onChange={(e) => set('bio', e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Division" id="division" error={errs.division}>
            <select id="division" className="input" value={form.division} onChange={(e) => set('division', e.target.value)}>
              <option value="">Choose…</option>
              {DIVISIONS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="City or area" id="city" error={errs.city}>
            <input id="city" maxLength={80} className="input" value={form.city} onChange={(e) => set('city', e.target.value)} />
          </Field>
        </div>
        <fieldset>
          <legend className="label">Categories <span className="font-normal text-muted">(up to 5, {form.niches.length} chosen)</span></legend>
          <div className="flex flex-wrap gap-2">
            {NICHES.map((n) => <button key={n} type="button" aria-pressed={form.niches.includes(n)} className="toggle" onClick={() => toggle('niches', n, 5)}>{nicheLabel(n)}</button>)}
          </div>
          {errs.niches && <p className="mt-1.5 text-sm font-medium text-danger-fg" role="alert">{errs.niches}</p>}
        </fieldset>
        <fieldset>
          <legend className="label">Languages</legend>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => <button key={l} type="button" aria-pressed={form.languages.includes(l)} className="toggle" onClick={() => toggle('languages', l, 8)}>{l}</button>)}
          </div>
          {errs.languages && <p className="mt-1.5 text-sm font-medium text-danger-fg" role="alert">{errs.languages}</p>}
        </fieldset>
      </section>}

      {section !== 'about' && <section id="socials" className={`scroll-mt-24 ${box('gap-4')}`} aria-label="Social accounts">
        {!section && <div>
          <h2 className="text-h3 font-bold">Social accounts</h2>
          <p className="mt-1 text-sm text-muted">Connect your accounts so brands see real, verified followers and engagement. Connecting one turns on your verified badge.</p>
        </div>}
        <ConnectedAccounts socials={data.profile.socials} />
        <div className="mt-2">
          <h3 className="font-bold">Other accounts</h3>
          <p className="mt-0.5 text-sm text-muted">Accounts you type in here show as self-reported. Once you connect a platform above, its numbers replace these.</p>
        </div>
        {form.socials.length === 0 && <p className="rounded-xl border border-dashed border-line-strong/50 px-4 py-6 text-center text-sm text-muted">No self-reported accounts.</p>}
        {form.socials.map((s, i) => (
          <fieldset key={i} className="grid gap-3 rounded-xl border border-line bg-surface-2 p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,9rem)_minmax(0,1fr)_minmax(0,9rem)]">
            <legend className="sr-only">Social account {i + 1}</legend>
            <Field label="Platform" id={`sp-${i}`} error={se(i, 'platform')}>
              <select id={`sp-${i}`} className="input" value={s.platform} onChange={(e) => setSocial(i, 'platform', e.target.value)}>
                {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)}
              </select>
            </Field>
            <Field label="Handle" id={`sh-${i}`} error={se(i, 'handle')}>
              <input id={`sh-${i}`} required className="input" placeholder="@yourname" value={s.handle} onChange={(e) => setSocial(i, 'handle', e.target.value)} />
            </Field>
            <Field label="Followers" id={`sf-${i}`} error={se(i, 'followers')}>
              <input id={`sf-${i}`} type="number" min={0} inputMode="numeric" required className="input" value={s.followers} onChange={(e) => setSocial(i, 'followers', e.target.value)} />
            </Field>
            <div className="sm:col-span-2 xl:col-span-3">
              <Field label="Profile link" optional id={`su-${i}`} error={se(i, 'url')}>
                <input id={`su-${i}`} type="url" className="input" placeholder="https://" value={s.url} onChange={(e) => setSocial(i, 'url', e.target.value)} />
              </Field>
            </div>
            <div className="flex justify-end sm:col-span-2 xl:col-span-3">
              <button type="button" className="btn-danger-ghost" onClick={() => set('socials', form.socials.filter((_, j) => j !== i))}>Remove account</button>
            </div>
          </fieldset>
        ))}
        {form.socials.length < 8 && <button type="button" className="btn-outline self-start" onClick={() => set('socials', [...form.socials, { ...emptySocial }])}><span aria-hidden="true">+</span> Add account</button>}
      </section>}

      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <div className={section ? 'flex justify-end' : 'sticky bottom-0 z-10 -mx-[clamp(1rem,4vw,2.5rem)] border-t border-line bg-canvas/90 px-[clamp(1rem,4vw,2.5rem)] py-3 backdrop-blur-md sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none'}>
        <button type="submit" className="btn-primary w-full sm:w-auto" disabled={save.isPending}><BusyLabel busy={save.isPending} busyText="Saving…">{section ? 'Save and continue' : 'Save profile'}</BusyLabel></button>
      </div>
    </form>
  );
}
