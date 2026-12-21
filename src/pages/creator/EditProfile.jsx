import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { DIVISIONS, LANGUAGES, NICHES, nicheLabel } from '../../lib/format';
import { Alert, BusyLabel, ErrorState, Field, PageHeader, PageSkeleton, apiErrors } from '../../components/ui';
import ImageUpload from '../../components/ImageUpload';
import ConnectedAccounts from '../../components/ConnectedAccounts';
import { useCreatorData, useRefreshCreator } from './useCreatorData';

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
  };
}

/**
 * section: 'about' or 'socials' shows just that part, as a step of the setup flow; onSaved moves it on.
 * Social accounts are only ever connected (ConnectedAccounts); there is nothing to type in for them.
 */
export default function EditProfile({ section, onSaved }) {
  const { data, isPending, isError, refetch } = useCreatorData();
  const refresh = useRefreshCreator();
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);
  const [errs, setErrs] = useState({});

  useEffect(() => {
    if (!data || form) return;
    setForm(toForm(data.profile));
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
      const { fields, message } = apiErrors(err, ['displayName', 'headline', 'bio', 'division', 'city', 'niches', 'languages', 'avatarUrl', 'coverUrl']);
      setErrs(Object.fromEntries(Object.entries(fields).map(([path, m]) => [path.split('.')[0], m])));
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

  function submit(e) {
    e.preventDefault();
    setMsg(null);
    setErrs({});
    // Setup needs these to move on; the full page lets them be saved a bit at a time.
    if (section === 'about' && (!form.bio.trim() || !form.niches.length)) {
      setErrs({ ...(!form.bio.trim() && { bio: 'Write a short bio.' }), ...(!form.niches.length && { niches: 'Choose at least one category.' }) });
      return;
    }
    // The socials step saves nothing: accounts are saved when they connect.
    if (section === 'socials') {
      if (!data.profile.socials?.some((s) => s.verified)) setMsg({ kind: 'error', text: 'Connect at least one social account to continue.' });
      else onSaved?.();
      return;
    }
    save.mutate({ ...form, division: form.division || undefined });
  }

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
          <p className="mt-1 text-sm text-muted">Connect your accounts so brands see real, verified followers and engagement. Brands see only the numbers, never your account names or links. Connecting one turns on your verified badge.</p>
        </div>}
        <ConnectedAccounts socials={data.profile.socials} />
      </section>}

      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <div className={section ? 'flex justify-end' : 'sticky bottom-0 z-10 -mx-[clamp(1rem,4vw,2.5rem)] border-t border-line bg-canvas/90 px-[clamp(1rem,4vw,2.5rem)] py-3 backdrop-blur-md sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none'}>
        <button type="submit" className="btn-primary w-full sm:w-auto" disabled={save.isPending}><BusyLabel busy={save.isPending} busyText="Saving…">{section === 'socials' ? 'Continue' : section ? 'Save and continue' : 'Save profile'}</BusyLabel></button>
      </div>
    </form>
  );
}
