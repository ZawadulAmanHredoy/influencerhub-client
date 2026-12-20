import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { Alert, CardFooterLink, ErrorState, PageHeader, PageSkeleton, PromptDialog } from '../../components/ui';
import { Icon } from '../../components/icons';
import MoneyPanel from '../../components/MoneyPanel';
import { CountUp } from '../../components/motion';

/**
 * Refunds the payment gateway couldn't send by itself. The team sends each one by hand, then records how
 * (for example the bKash transaction ID). Hidden when there are none.
 */
function Refunds() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['admin-refunds'], queryFn: () => api('/admin/refunds') });
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null);
  const done = useMutation({
    mutationFn: ({ id, note }) => api(`/admin/refunds/${id}/done`, { method: 'POST', body: { note } }),
    onSuccess: () => { setOpen(null); setError(null); qc.invalidateQueries({ queryKey: ['admin-refunds'] }); qc.invalidateQueries({ queryKey: ['admin-stats'] }); },
    onError: (e) => { setOpen(null); setError(e.message); },
  });
  if (!data?.items?.length) return null;
  return (
    <section className="card flex flex-col gap-3 border-danger-fg/25 p-[clamp(1.125rem,3vw,1.75rem)]" aria-labelledby="refunds">
      <div className="flex items-center gap-2"><Icon name="returned" className="h-5 w-5 text-danger-fg" /><h2 id="refunds" className="text-h3 font-bold">Refunds to send by hand</h2></div>
      <p className="text-sm text-muted">The payment gateway couldn’t refund these automatically. Send the money back yourself, then mark each one done.</p>
      {error && <Alert>{error}</Alert>}
      <ul className="flex flex-col divide-y divide-line">
        {data.items.map((p) => (
          <li key={p._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span className="min-w-0 flex-[1_1_16rem]">
              <span className="block"><strong className="font-display tabular-nums">{formatBDT(p.refundAmount)}</strong> to {p.brandProfile?.companyName || p.user?.email || 'brand'} · {p.order ? <Link to={`/admin/orders/${p.order._id}`} className="link">{p.order.number}</Link> : p.title}</span>
              <span className="block text-xs break-words text-muted">{p.gateway} · {p.transactionId || 'no transaction ID'}{p.refundNote ? ` · ${p.refundNote}` : ''}</span>
            </span>
            <button type="button" className="btn-outline" disabled={done.isPending} onClick={() => setOpen(p)}>Mark refunded</button>
          </li>
        ))}
      </ul>
      <PromptDialog open={Boolean(open)} onClose={() => setOpen(null)} busy={done.isPending} confirmLabel="Mark refunded"
        title={open ? `Refund ${formatBDT(open.refundAmount)}` : 'Refund'} label="How was it refunded?" hint="For example the bKash transaction ID."
        onSubmit={(note) => done.mutate({ id: open._id, note })} />
    </section>
  );
}

export default function AdminDashboard() {
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['admin-stats'], queryFn: () => api('/admin/stats') });
  if (isPending) return <PageSkeleton shape="dashboard" />;
  if (isError && !data) return <ErrorState title="Could not load the dashboard" onRetry={refetch} />;
  const s = data;
  const todo = [
    [s.creators.pending || 0, 'creator profile(s) to review', '/admin/creators'],
    [s.orders.disputed || 0, 'open dispute(s)', '/admin/orders'],
    [s.pendingPayouts.count, 'payout request(s)', '/admin/payouts'],
    [s.flagged || 0, 'flagged account(s)', '/admin/flagged'],
  ];

  const breakdown = (title, parts, colors) => {
    const total = parts.reduce((n, [, v]) => n + v, 0) || 1;
    return (
      <div className="flex min-w-0 flex-col gap-3 border-t border-line pt-5">
        <h2 className="text-h3 font-bold">{title}</h2>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
          {parts.map(([k, v], i) => v > 0 && <span key={k} className={colors[i % colors.length]} style={{ width: `${(v / total) * 100}%` }} />)}
        </div>
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,6.5rem),1fr))] gap-x-4 gap-y-2 text-sm">
          {parts.map(([k, v], i) => (
            <div key={k} className="flex items-center gap-2">
              <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${colors[i % colors.length]}`} />
              <dt className="text-muted">{k}</dt><dd className="ml-auto font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Dashboard" />
      {/* What needs the team comes first, then where the money is. */}
      <div className="grid gap-[clamp(1rem,2.5vw,1.5rem)] lg:grid-cols-[minmax(0,1.2fr)_minmax(18rem,1fr)]">
        <section className="card flex min-w-0 flex-col p-[clamp(1.125rem,3vw,1.75rem)]" aria-labelledby="todo">
          <h2 id="todo" className="text-h2 font-bold">Needs attention</h2>
          <ul className="stagger mt-3 flex flex-col divide-y divide-line">
            {todo.map(([n, label, to]) => (
              <li key={to}><Link to={to} className="group -mx-2 flex min-h-14 items-center gap-4 rounded-xl px-2 py-2 transition hover:bg-surface-2">
                <span className={`flex h-10 min-w-10 items-center justify-center rounded-full px-2 font-display text-lg font-extrabold tabular-nums ${n ? 'bg-brand text-on-brand' : 'bg-surface-2 text-muted'}`}><CountUp value={n} duration={600} /></span>
                <span className={`min-w-0 flex-1 ${n ? 'font-semibold' : 'text-muted'}`}>{label}</span>
                <Icon name="chevronRight" className="h-5 w-5 text-muted transition motion-safe:group-hover:translate-x-0.5 group-hover:text-ink" /></Link></li>
            ))}
          </ul>
          <CardFooterLink to="/admin/orders">All orders</CardFooterLink>
        </section>
        <MoneyPanel title="Held in escrow" lead={{ amount: s.heldInEscrow, hint: 'Paid orders not finished yet' }}
          rows={[
            { label: 'Payouts to send', hint: `${s.pendingPayouts.count} request(s)`, amount: s.pendingPayouts.amount, to: '/admin/payouts' },
            { label: 'Revenue (fees)', hint: `${s.completed.count} completed orders`, amount: s.completed.fees },
            { label: 'Sales (GMV)', hint: 'What brands paid on completed orders', amount: s.completed.gmv },
            { label: 'Plan revenue', hint: `${s.planRevenue?.count || 0} plan payment(s)`, amount: s.planRevenue?.amount || 0 },
            { label: 'Hire post deposits', hint: `${s.openHirePosts?.count || 0} open post(s)`, amount: s.openHirePosts?.amount || 0, to: '/admin/hire-posts' },
          ]} />
      </div>
      <Refunds />
      <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-4" aria-label="Users and profiles">
        {breakdown('Users', [['Creators', s.users.creator || 0], ['Brands', s.users.brand || 0], ['Not chosen', s.users.none || 0]], ['bg-brand', 'bg-line-strong', 'bg-brand-tint'])}
        {breakdown('Creator profiles', [['Live', s.creators.approved || 0], ['Waiting', s.creators.pending || 0], ['Drafts', s.creators.draft || 0], ['Rejected', s.creators.rejected || 0]], ['bg-brand', 'bg-line-strong', 'bg-brand-tint', 'bg-danger'])}
      </section>
    </div>
  );
}
