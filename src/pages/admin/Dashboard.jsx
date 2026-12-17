import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { PageSpinner } from '../../components/ui';

export default function AdminDashboard() {
  const { data, isPending } = useQuery({ queryKey: ['admin-stats'], queryFn: () => api('/admin/stats') });
  if (isPending) return <PageSpinner />;
  const s = data;
  const tiles = [
    ['Revenue (fees)', formatBDT(s.completed.fees), `${s.completed.count} completed orders`],
    ['Sales (GMV)', formatBDT(s.completed.gmv), 'What brands paid on completed orders'],
    ['Held in escrow', formatBDT(s.heldInEscrow), 'Paid orders not finished yet'],
    ['Payouts to send', formatBDT(s.pendingPayouts.amount), `${s.pendingPayouts.count} request(s)`],
  ];
  const todo = [
    [s.creators.pending || 0, 'creator profile(s) to review', '/admin/creators'],
    [s.orders.disputed || 0, 'open dispute(s)', '/admin/orders'],
    [s.pendingPayouts.count, 'payout request(s)', '/admin/payouts'],
  ];

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Admin dashboard</h1>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        {tiles.map(([l, v, h]) => <div key={l} className="card p-5"><div className="text-sm text-muted">{l}</div><div className="mt-1.5 text-2xl font-bold">{v}</div><div className="mt-1 text-xs text-muted">{h}</div></div>)}
      </div>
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
