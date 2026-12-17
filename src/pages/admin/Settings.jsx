import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Alert, Field, PageSpinner, Spinner } from '../../components/ui';

const FIELDS = [
  ['brandFeePct', 'Brand service fee (%)', 'Added on top of the package price.', 0.5],
  ['creatorFeePct', 'Creator commission (%)', 'Taken from the creator\'s earnings.', 0.5],
  ['acceptWindowHours', 'Time to accept (hours)', 'After this, the order expires and the brand is refunded.', 1],
  ['autoApproveDays', 'Auto-approve after (days)', 'If the brand does not respond to a delivery.', 1],
  ['payoutHoldDays', 'Payout hold (days)', 'How long approved earnings wait before they can be withdrawn.', 1],
  ['minPayout', 'Minimum payout (৳)', '', 1],
];

export default function AdminSettings() {
  const qc = useQueryClient();
  const { data, isPending } = useQuery({ queryKey: ['admin-settings'], queryFn: () => api('/admin/settings') });
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(() => { if (data && !f) setF(Object.fromEntries(FIELDS.map(([k]) => [k, String(data.settings[k])]))); }, [data, f]);
  const save = useMutation({
    mutationFn: (body) => api('/admin/settings', { method: 'PATCH', body }),
    onSuccess: () => { setMsg({ kind: 'success', text: 'Saved. New orders use these settings.' }); qc.invalidateQueries({ queryKey: ['admin-settings'] }); },
    onError: (e) => setMsg({ kind: 'error', text: e.details?.map((d) => `${d.path}: ${d.message}`).join('; ') || e.message }),
  });
  if (isPending || !f) return <PageSpinner />;

  return (
    <form className="flex max-w-xl flex-col gap-6" onSubmit={(e) => { e.preventDefault(); setMsg(null); save.mutate(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Number(v)]))); }}>
      <h1 className="text-3xl font-bold">Settings</h1>
      <div className="card grid gap-4 p-6 sm:grid-cols-2">
        {FIELDS.map(([k, label, hint, step]) => (
          <Field key={k} label={label} id={k} hint={hint || undefined}>
            <input id={k} type="number" min={0} step={step} required className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
          </Field>
        ))}
      </div>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <button type="submit" className="btn-primary self-start" disabled={save.isPending}>{save.isPending ? <Spinner /> : 'Save settings'}</button>
    </form>
  );
}
