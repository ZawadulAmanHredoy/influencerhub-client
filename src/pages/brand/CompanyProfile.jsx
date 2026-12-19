import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Alert, Field, PageSpinner, Spinner } from '../../components/ui';
import ImageUpload from '../../components/ImageUpload';
import { DIVISIONS } from '../../lib/format';
import { errorText } from '../../lib/hire';

const INDUSTRIES = ['Fashion and clothing', 'Beauty and personal care', 'Food and restaurants', 'Electronics and tech', 'E-commerce', 'Education', 'Health', 'Travel', 'Finance', 'Real estate', 'Other'];

export default function CompanyProfile() {
  const qc = useQueryClient();
  const { data, isPending } = useQuery({ queryKey: ['brand-self'], queryFn: () => api('/brand/profile') });
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    if (data && !f) {
      const p = data.profile;
      setF({ companyName: p.companyName || '', logoUrl: p.logoUrl || null, website: p.website || '', industry: p.industry || '', contactName: p.contactName || '', contactPhone: p.contactPhone || '', about: p.about || '', city: p.city || '' });
    }
  }, [data, f]);

  const save = useMutation({
    mutationFn: (body) => api('/brand/profile', { method: 'PATCH', body }),
    onSuccess: () => {
      setMsg({ kind: 'success', text: 'Saved.' });
      qc.invalidateQueries({ queryKey: ['brand-self'] });
      qc.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (err) => setMsg({ kind: 'error', text: err.details?.some?.((d) => d.found) ? errorText(err) : err.details?.map?.((d) => `${d.path}: ${d.message}`).join('; ') || err.message }),
  });

  if (isPending || !f) return <PageSpinner />;
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); setMsg(null); save.mutate(f); }} className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Company profile</h1>
      <div className="card flex flex-col gap-4 p-6">
        <ImageUpload kind="logo" label="Logo" shape="round" value={f.logoUrl} onChange={(v) => set('logoUrl', v)} />
        <Field label="Company or brand name" id="companyName">
          <input id="companyName" required minLength={2} maxLength={120} className="input" value={f.companyName} onChange={(e) => set('companyName', e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Industry" id="industry">
            <select id="industry" className="input" value={f.industry} onChange={(e) => set('industry', e.target.value)}>
              <option value="">Choose…</option>
              {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
            </select>
          </Field>
          <Field label="Website or Facebook page" id="website">
            <input id="website" type="url" placeholder="https://" className="input" value={f.website} onChange={(e) => set('website', e.target.value)} />
          </Field>
          <Field label="City" id="city">
            <select id="city" className="input" value={f.city} onChange={(e) => set('city', e.target.value)}>
              <option value="">Choose…</option>
              {DIVISIONS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="Contact person" id="contactName">
            <input id="contactName" maxLength={120} className="input" value={f.contactName} onChange={(e) => set('contactName', e.target.value)} />
          </Field>
          <Field label="Contact phone" id="contactPhone" hint="Only our team sees this.">
            <input id="contactPhone" type="tel" maxLength={30} className="input" value={f.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} />
          </Field>
        </div>
        <Field label="About the brand" id="about" hint="Creators see this on your hire posts and brand page. Don't add phone numbers, emails or links.">
          <textarea id="about" rows={5} maxLength={2000} className="input" value={f.about} onChange={(e) => set('about', e.target.value)} />
        </Field>
      </div>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <button type="submit" className="btn-primary self-start" disabled={save.isPending}>{save.isPending ? <Spinner /> : 'Save'}</button>
    </form>
  );
}
