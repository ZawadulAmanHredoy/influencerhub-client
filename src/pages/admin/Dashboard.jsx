import { Link } from 'react-router';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { Alert, PageSpinner } from '../../components/ui';

function Refunds() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['admin-refunds'], queryFn: () => api('/admin/refunds') });
  const [error, setError] = useState(null);
  const done = useMutation({
    mutationFn: ({ id, note }) => api(`/admin/refunds/${id}/done`, { method: 'POST', body: { note } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-refunds'] }); qc.invalidateQueries({ queryKey: ['admin-stats'] }); },
    onError: (e) => setError(e.message),
  });
  if (!data?.items.length) return null;
  return (
    <section className="card flex flex-col gap-3 border-[#F5C2C0] p-6" aria-labelledby="refunds">
      <h2 id="refunds" className="text-lg font-bold">Refunds to send by hand</h2>
      <p className="text-sm text-muted">The payment gateway couldn't refund these automatically. Send the money back yourself, then mark each one done.</p>
      {error && <Alert>{error}</Alert>}
      {data.items.map((p) => (
        <div key={p._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFEFF4] p-4">
          <span><strong>{formatBDT(p.refundAmount)}</strong> to {p.brandProfile?.companyName || p.user?.email || 'brand'} · {p.order ? <Link to={`/admin/orders/${p.order._id}`} className="text-brand">{p.order.number}</Link> : p.title}<br /><span className="text-xs text-muted">{p.gateway} · {p.transactionId || 'no transaction id'} · {p.refundNote}</span></span>
          <button type="button" className="btn-outline" disabled={done.isPending} onClick={() => { const note = window.prompt('How was it refunded? (for example the bKash transaction ID)'); if (note?.trim()) done.mutate({ id: p._id, note: note.trim() }); }}>Mark refunded</button>
        </div>
      ))}
    </section>
  );
}

export default function AdminDashboard() {
  const { data, isPending } = useQuery({ queryKey: ['admin-stats'], queryFn: () => api('/admin/stats') });
  if (isPending) return <PageSpinner />;
  const s = data;
  const tiles = [
    ['Revenue (fees)', formatBDT(s.completed.fees), `${s.completed.count} completed orders`],
    ['Sales (GMV)', formatBDT(s.completed.gmv), 'What brands paid on completed orders'],
    ['Held in escrow', formatBDT(s.heldInEscrow), 'Paid orders not finished yet'],
    ['Payouts to send', formatBDT(s.pendingPayouts.amount), `${s.pendingPayouts.count} request(s)`],
    ['Plan revenue', formatBDT(s.planRevenue?.amount || 0), `${s.planRevenue?.count || 0} plan payment(s)`],
    ['Hire post deposits', formatBDT(s.openHirePosts?.amount || 0), `${s.openHirePosts?.count || 0} open post(s)`],
  ];
  const todo = [
    [s.creators.pending || 0, 'creator profile(s) to review', '/admin/creators'],
    [s.orders.disputed || 0, 'open dispute(s)', '/admin/orders'],
    [s.pendingPayouts.count, 'payout request(s)', '/admin/payouts'],
    [s.flagged || 0, 'flagged account(s)', '/admin/flagged'],
  ];

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Admin dashboard</h1>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        {tiles.map(([l, v, h]) => <div key={l} className="card p-5"><div className="text-sm text-muted">{l}</div><div className="mt-1.5 text-2xl font-bold">{v}</div><div className="mt-1 text-xs text-muted">{h}</div></div>)}
      </div>
      <Refunds />
      <section className="card p-6" aria-labelledby="todo">
        <h2 id="todo" className="text-lg font-bold">Needs attention</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {todo.map(([n, label, to]) => (
            <li key={to}><Link to={to} className="flex min-h-12 items-center gap-3 rounded-xl border border-[#EFEFF4] px-4 hover:bg-soft">
              <span className={`flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-sm font-bold ${n ? 'bg-sun text-ink' : 'bg-soft text-muted'}`}>{n}</span>{label}</Link></li>
          ))}
        </ul>
      </section>
      <section className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
        <div className="card p-5"><h2 className="font-bold">Users</h2><p className="mt-2 text-sm text-ink-2">Creators {s.users.creator || 0} · Brands {s.users.brand || 0} · Not chosen {s.users.none || 0}</p></div>
        <div className="card p-5"><h2 className="font-bold">Creator profiles</h2><p className="mt-2 text-sm text-ink-2">Live {s.creators.approved || 0} · Waiting {s.creators.pending || 0} · Drafts {s.creators.draft || 0} · Rejected {s.creators.rejected || 0}</p></div>
      </section>
    </div>
  );
}
