import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { Alert, EmptyState, PageSpinner } from '../../components/ui';

const TABS = { requested: 'To send', sent: 'Sent', rejected: 'Returned' };
const METHOD = { bkash: 'bKash', nagad: 'Nagad', bank: 'Bank' };

function Row({ p }) {
  const qc = useQueryClient();
  const [ref, setRef] = useState('');
  const [error, setError] = useState(null);
  const m = useMutation({
    mutationFn: ({ action, body }) => api(`/admin/payouts/${p._id}/${action}`, { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-payouts'] }),
    onError: (e) => setError(e.message),
  });
  const d = p.method || {};
  return (
    <li className="card flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p><strong className="text-lg">{formatBDT(p.amount)}</strong> to <Link to={`/c/${p.creator?.slug}`} className="font-semibold text-brand">{p.creator?.displayName}</Link></p>
        <span className="text-sm text-muted">Requested {formatDate(p.createdAt)}</span>
      </div>
      <p className="text-sm">{METHOD[d.method]}: <strong>{d.accountNumber}</strong> ({d.accountName}){d.bankName ? `, ${d.bankName}, ${d.branch}` : ''}</p>
      {p.status === 'requested' ? (
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); m.mutate({ action: 'sent', body: { reference: ref.trim() } }); }}>
          <label htmlFor={`ref-${p._id}`} className="sr-only">Transaction reference</label>
          <input id={`ref-${p._id}`} required minLength={3} className="input max-w-xs" placeholder="Transaction ID / reference" value={ref} onChange={(e) => setRef(e.target.value)} />
          <button type="submit" className="btn-primary" disabled={m.isPending}>Mark as sent</button>
          <button type="button" className="btn-ghost" disabled={m.isPending} onClick={() => { const note = window.prompt('Why are you returning this request? The creator sees this.'); if (note?.trim()) m.mutate({ action: 'reject', body: { note: note.trim() } }); }}>Return</button>
        </form>
      ) : <p className="text-sm text-muted">{p.reference ? `Reference ${p.reference}` : p.adminNote}</p>}
      {error && <Alert>{error}</Alert>}
    </li>
  );
}

export default function AdminPayouts() {
  const [status, setStatus] = useState('requested');
  const { data, isPending } = useQuery({ queryKey: ['admin-payouts', status], queryFn: () => api('/admin/payouts', { query: { status } }) });
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Payouts</h1>
        <p className="mt-1 text-muted">Send the money by bKash, Nagad or bank yourself, then mark it as sent with the transaction ID.</p>
      </div>
      <div role="tablist" className="flex flex-wrap gap-2">
        {Object.entries(TABS).map(([k, v]) => (
          <button key={k} role="tab" type="button" aria-selected={status === k} onClick={() => setStatus(k)}
            className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${status === k ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>{v}</button>
        ))}
      </div>
      {isPending ? <PageSpinner /> : data.items.length === 0 ? <EmptyState title="Nothing here" /> : (
        <ul className="flex flex-col gap-3">{data.items.map((p) => <Row key={p._id} p={p} />)}</ul>
      )}
    </div>
  );
}
