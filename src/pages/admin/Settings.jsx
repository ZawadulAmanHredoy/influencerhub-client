import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Alert, BusyLabel, ErrorState, Field, PageHeader, PageSkeleton, apiErrors } from '../../components/ui';

const FIELDS = [
  ['brandFeePct', 'Brand service fee (%)', 'Added on top of the package price.', 0.5],
  ['creatorFeePct', 'Creator commission (%)', 'Taken from the creator\'s earnings.', 0.5],
  ['acceptWindowHours', 'Time to accept (hours)', 'After this, the order expires and the brand is refunded.', 1],
  ['autoApproveDays', 'Auto-approve after (days)', 'If the brand does not respond to a delivery.', 1],
  ['payoutHoldDays', 'Payout hold (days)', 'How long approved earnings wait before they can be withdrawn.', 1],
  ['minPayout', 'Minimum payout (৳)', '', 1],
  ['creatorPlanPrice', 'Creator plan (৳ a month)', 'What creators pay to stay listed and apply to hire posts.', 1],
  ['creatorTrialDays', 'Creator free trial (days)', 'Given once, when a creator joins.', 1],
];

// Brand plan columns: key, label, input type. -1 means no limit.
const PLAN_COLS = [['name', 'Name', 'text'], ['price', 'Price (৳ a month)', 'number'], ['visibleCreators', 'Creators shown (-1 = all)', 'number'], ['openPosts', 'Open hire posts (-1 = no limit)', 'number']];

export default function AdminSettings() {
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['admin-settings'], queryFn: () => api('/admin/settings') });
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState(null);
  const [errs, setErrs] = useState({});
  const [plans, setPlans] = useState(null);
  useEffect(() => {
    if (data && !f) {
      setF(Object.fromEntries(FIELDS.map(([k]) => [k, String(data.settings[k] ?? '')])));
      setPlans((data.settings.brandPlans || []).map((p) => ({ ...p })));
    }
  }, [data, f]);
  const setPlan = (i, k, v) => setPlans(plans.map((p, j) => (j === i ? { ...p, [k]: v } : p)));
  const save = useMutation({
    mutationFn: (body) => api('/admin/settings', { method: 'PATCH', body }),
    onSuccess: () => { setErrs({}); setMsg({ kind: 'success', text: 'Saved. New orders use these settings.' }); qc.invalidateQueries({ queryKey: ['admin-settings'] }); },
    onError: (e) => {
      const { fields, message } = apiErrors(e, [...FIELDS.map(([k]) => k), 'brandPlans']);
      setErrs(fields);
      setMsg({ kind: 'error', text: message });
    },
  });
  if (isError && !data) return <ErrorState title="Could not load settings" onRetry={refetch} />;
  if (isPending || !f || !plans) return <PageSkeleton shape="form" />;

  const group = (title, keys) => (
    <fieldset className="card grid gap-4 p-[clamp(1.125rem,3vw,1.5rem)] sm:grid-cols-2">
      <legend className="sr-only">{title}</legend>
      <h2 aria-hidden="true" className="text-h3 font-bold sm:col-span-2">{title}</h2>
      {FIELDS.filter(([k]) => keys.includes(k)).map(([k, label, hint, step]) => (
        <Field key={k} label={label} id={k} hint={hint || undefined} error={errs[k]}>
          <input id={k} type="number" inputMode="decimal" min={0} step={step} required className="input tabular-nums" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        </Field>
      ))}
    </fieldset>
  );

  return (
    <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); setMsg(null); setErrs({}); save.mutate({
      ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Number(v)])),
      brandPlans: plans.map((p) => ({ key: p.key, name: p.name.trim(), price: Number(p.price), visibleCreators: Number(p.visibleCreators), openPosts: Number(p.openPosts) })),
    }); }}>
      <PageHeader title="Settings" description="Marketplace fees, timings and plans. Fee and timing changes apply to new orders only." />
      {group('Fees', ['brandFeePct', 'creatorFeePct', 'minPayout'])}
      {group('Timings', ['acceptWindowHours', 'autoApproveDays', 'payoutHoldDays'])}
      {group('Creator plan', ['creatorPlanPrice', 'creatorTrialDays'])}
      <fieldset className="card flex flex-col gap-4 p-[clamp(1.125rem,3vw,1.5rem)]">
        <legend className="sr-only">Brand plans</legend>
        <div aria-hidden="true">
          <h2 className="text-h3 font-bold">Brand plans</h2>
          <p className="mt-1 text-sm text-muted">How many creators each plan shows and how many hire posts it can keep open. Brands always see creators who applied to their posts.</p>
        </div>
        {plans.length === 0 ? <p className="text-sm text-muted">No brand plans are set up on the server.</p> : plans.map((p, i) => (
          <div key={p.key} className="grid gap-3 rounded-xl border border-line p-4 sm:grid-cols-2 xl:grid-cols-4">
            {PLAN_COLS.map(([k, label, type]) => (
              <Field key={k} label={label} id={`plan-${p.key}-${k}`} error={errs[`brandPlans.${i}.${k}`]}>
                <input id={`plan-${p.key}-${k}`} type={type} inputMode={type === 'number' ? 'numeric' : undefined} required className={`input ${type === 'number' ? 'tabular-nums' : ''}`} min={type === 'number' ? (k === 'price' ? 0 : -1) : undefined}
                  disabled={p.key === 'free' && k === 'price'} value={p[k]} onChange={(e) => setPlan(i, k, e.target.value)} />
              </Field>
            ))}
          </div>
        ))}
      </fieldset>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <button type="submit" className="btn-primary self-start" disabled={save.isPending}><BusyLabel busy={save.isPending} busyText="Saving…">Save settings</BusyLabel></button>
    </form>
  );
}
