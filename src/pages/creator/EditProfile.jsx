import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { DIVISIONS, LANGUAGES, NICHES, PLATFORMS, PLATFORM_LABELS, nicheLabel } from '../../lib/format';
import { Alert, Field, PageSpinner, Spinner } from '../../components/ui';
import ImageUpload from '../../components/ImageUpload';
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
    socials: (p.socials || []).map((s) => ({ ...s, url: s.url || '', followers: String(s.followers ?? '') })),
  };
}

export default function EditProfile() {
  const { data, isPending } = useCreatorData();
  const refresh = useRefreshCreator();
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => { if (data && !form) setForm(toForm(data.profile)); }, [data, form]);

  const save = useMutation({
    mutationFn: (body) => api('/creator/profile', { method: 'PATCH', body }),
    onSuccess: () => { setMsg({ kind: 'success', text: 'Saved.' }); refresh(); },
    onError: (err) => setMsg({ kind: 'error', text: err.details?.map((d) => `${d.path}: ${d.message}`).join('; ') || err.message }),
  });

  if (isPending || !form) return <PageSpinner />;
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
    const body = {
      ...form,
      division: form.division || undefined,
      socials: form.socials.filter((s) => s.handle.trim()).map((s) => ({
        platform: s.platform, handle: s.handle.trim().replace(/^@/, ''), url: s.url.trim(), followers: Number(s.followers) || 0,
      })),
    };
    save.mutate(body);
  }

  const chip = (active) => `min-h-10 rounded-full border px-4 text-sm font-semibold ${active ? 'border-brand bg-brand-soft text-brand-dark' : 'border-line bg-white text-ink-2'}`;

  return (
    <form onSubmit={submit} className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold">My profile</h1>
      {data.profile.status === 'approved' && <Alert kind="info">Your profile is live. Changes show right away.</Alert>}

      <section className="card flex flex-col gap-5 p-6">
        <ImageUpload kind="avatar" label="Profile photo" shape="round" value={form.avatarUrl} onChange={(v) => set('avatarUrl', v)} />
        <ImageUpload kind="cover" label="Cover image" value={form.coverUrl} onChange={(v) => set('coverUrl', v)} />
        <Field label="Display name" id="displayName">
          <input id="displayName" required minLength={2} maxLength={80} className="input" value={form.displayName} onChange={(e) => set('displayName', e.target.value)} />
        </Field>
        <Field label="Headline" id="headline" hint="One line brands see first, e.g. Food reviewer from Chattogram.">
          <input id="headline" maxLength={120} className="input" value={form.headline} onChange={(e) => set('headline', e.target.value)} />
        </Field>
        <Field label="Bio" id="bio" hint={`${form.bio.length}/2000`}>
          <textarea id="bio" rows={5} maxLength={2000} className="input" value={form.bio} onChange={(e) => set('bio', e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Division" id="division">
            <select id="division" className="input" value={form.division} onChange={(e) => set('division', e.target.value)}>
              <option value="">Choose…</option>
              {DIVISIONS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="City or area" id="city">
            <input id="city" maxLength={80} className="input" value={form.city} onChange={(e) => set('city', e.target.value)} />
          </Field>
        </div>
        <fieldset>
          <legend className="label">Categories (up to 5)</legend>
          <div className="flex flex-wrap gap-2">
            {NICHES.map((n) => <button key={n} type="button" aria-pressed={form.niches.includes(n)} className={chip(form.niches.includes(n))} onClick={() => toggle('niches', n, 5)}>{nicheLabel(n)}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend className="label">Languages</legend>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => <button key={l} type="button" aria-pressed={form.languages.includes(l)} className={chip(form.languages.includes(l))} onClick={() => toggle('languages', l, 8)}>{l}</button>)}
          </div>
        </fieldset>
      </section>

      <section id="socials" className="card flex flex-col gap-4 p-6" aria-labelledby="socials-h">
        <div>
          <h2 id="socials-h" className="text-lg font-bold">Social accounts</h2>
          <p className="text-sm text-muted">Our team checks follower counts before approving your profile.</p>
        </div>
        {form.socials.map((s, i) => (
          <div key={i} className="grid gap-3 rounded-xl border border-[#EFEFF4] p-4 sm:grid-cols-[140px_1fr_140px_auto] sm:items-end">
            <Field label="Platform" id={`sp-${i}`}>
              <select id={`sp-${i}`} className="input" value={s.platform} onChange={(e) => setSocial(i, 'platform', e.target.value)}>
                {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)}
              </select>
            </Field>
            <Field label="Handle" id={`sh-${i}`}>
              <input id={`sh-${i}`} required className="input" placeholder="@yourname" value={s.handle} onChange={(e) => setSocial(i, 'handle', e.target.value)} />
            </Field>
            <Field label="Followers" id={`sf-${i}`}>
              <input id={`sf-${i}`} type="number" min={0} required className="input" value={s.followers} onChange={(e) => setSocial(i, 'followers', e.target.value)} />
            </Field>
            <button type="button" className="btn-ghost text-red-700" onClick={() => set('socials', form.socials.filter((_, j) => j !== i))}>Remove</button>
            <div className="sm:col-span-4">
              <Field label="Profile link (optional)" id={`su-${i}`}>
                <input id={`su-${i}`} type="url" className="input" placeholder="https://" value={s.url} onChange={(e) => setSocial(i, 'url', e.target.value)} />
              </Field>
            </div>
          </div>
        ))}
        {form.socials.length < 8 && <button type="button" className="btn-outline self-start" onClick={() => set('socials', [...form.socials, { ...emptySocial }])}>Add account</button>}
      </section>

      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <button type="submit" className="btn-primary self-start" disabled={save.isPending}>{save.isPending ? <Spinner /> : 'Save profile'}</button>
    </form>
  );
}
