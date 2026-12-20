import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { Alert, BusyLabel, EmptyState, ErrorState, FilterPills, PageHeader, PageSkeleton, PromptDialog } from '../../components/ui';

const TABS = { requested: 'To send', sent: 'Sent', rejected: 'Returned' };
const METHOD = { bkash: 'bKash', nagad: 'Nagad', bank: 'Bank' };

function Row({ p }) {
  const qc = useQueryClient();
  const [ref, setRef] = useState('');
  const [error, setError] = useState(null);
  const [returning, setReturning] = useState(false);
  const m = useMutation({
    mutationFn: ({ action, body }) => api(`/admin/payouts/${p._id}/${action}`, { method: 'POST', body }),
    onSuccess: () => { setReturning(false); qc.invalidateQueries({ queryKey: ['admin-payouts'] }); },
    onError: (e) => { setReturning(false); setError(e.message); },
  });
  const d = p.method || {};
  return (
    <li className="card flex flex-col gap-4 p-[clamp(1rem,3vw,1.25rem)]">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="min-w-0"><strong className="font-display text-h3 tabular-nums">{formatBDT(p.amount)}</strong> <span className="text-muted">to</span> <Link to={`/c/${p.creator?.slug}`} className="link">{p.creator?.displayName}</Link></p>
        <span className="text-sm text-muted">Requested {formatDate(p.createdAt)}</span>
      </div>
      <dl className="grid gap-x-6 gap-y-2 rounded-xl bg-surface-2 p-4 text-sm sm:grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))]">
        <div className="min-w-0"><dt className="text-xs text-muted">Method</dt><dd className="font-semibold">{METHOD[d.method]}</dd></div>
        <div className="min-w-0"><dt className="text-xs text-muted">Account number</dt><dd className="font-semibold break-all tabular-nums">{d.accountNumber}</dd></div>
        <div className="min-w-0"><dt className="text-xs text-muted">Account name</dt><dd className="font-semibold break-words">{d.accountName}</dd></div>
        {d.bankName && <div className="min-w-0"><dt className="text-xs text-muted">Bank and branch</dt><dd className="font-semibold break-words">{d.bankName}, {d.branch}</dd></div>}
      </dl>
      {p.status === 'requested' ? (
        <form className="flex flex-wrap items-start gap-2" onSubmit={(e) => { e.preventDefault(); setError(null); m.mutate({ action: 'sent', body: { reference: ref.trim() } }); }}>
          <label htmlFor={`ref-${p._id}`} className="sr-only">Transaction reference</label>
          <input id={`ref-${p._id}`} required minLength={3} className="input min-w-0 flex-[1_1_14rem] sm:max-w-[20rem]" placeholder="Transaction ID / reference" value={ref} onChange={(e) => setRef(e.target.value)} />
          <button type="submit" className="btn-primary" disabled={m.isPending}><BusyLabel busy={m.isPending && !returning} busyText="Saving…">Mark as sent</BusyLabel></button>
          <button type="button" className="btn-ghost" disabled={m.isPending} onClick={() => setReturning(true)}>Return</button>
        </form>
      ) : <p className="text-sm break-words text-muted">{p.reference ? `Reference ${p.reference}` : p.adminNote}</p>}
      {error && <Alert>{error}</Alert>}
      <PromptDialog open={returning} onClose={() => setReturning(false)} busy={m.isPending}
        title="Return this payout request?" label="Why are you returning it?" hint="The creator sees this." confirmLabel="Return request" tone="danger"
        onSubmit={(note) => { setError(null); m.mutate({ action: 'reject', body: { note } }); }} />
    </li>
  );
}

export default function AdminPayouts() {
  const [status, setStatus] = useState('requested');
  const { data, isPending, refetch } = useQuery({ queryKey: ['admin-payouts', status], queryFn: () => api('/admin/payouts', { query: { status } }) });
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Payouts" description="Send the money by bKash, Nagad or bank yourself, then mark it as sent with the transaction ID." />
      <FilterPills label="Filter payouts" options={Object.entries(TABS)} value={status} onChange={setStatus} />
      {isPending ? <PageSkeleton shape="rows" /> : !data ? <ErrorState title="Could not load payouts" onRetry={refetch} /> : data.items.length === 0 ? <EmptyState title="Nothing here">No payout requests in this list.</EmptyState> : (
        <ul className="flex flex-col gap-3">{data.items.map((p) => <Row key={p._id} p={p} />)}</ul>
      )}
    </div>
  );
}
