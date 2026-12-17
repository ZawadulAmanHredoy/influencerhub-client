import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT, PLATFORM_LABELS } from '../../lib/format';
import { StatusBadge, formatDate, timeLeft } from '../../lib/orders';
import { EmptyState, PageSpinner } from '../../components/ui';

const FILTERS = {
  brand: { '': 'All', 'pending_acceptance,in_progress,revision_requested': 'Active', delivered: 'Needs approval', completed: 'Completed', 'declined,expired,cancelled,refunded,disputed': 'Other' },
  creator: { '': 'All', pending_acceptance: 'New requests', 'in_progress,revision_requested': 'To do', delivered: 'Delivered', completed: 'Completed', 'declined,expired,refunded,disputed': 'Other' },
  admin: { '': 'All', disputed: 'Disputes', 'pending_acceptance,in_progress,revision_requested,delivered': 'Active', completed: 'Completed', 'declined,expired,cancelled,refunded': 'Closed' },
};

export default function OrdersList({ side }) {
  const [status, setStatus] = useState(side === 'admin' ? 'disputed' : '');
  const [page, setPage] = useState(1);
  const { data, isPending } = useQuery({
    queryKey: ['orders', side, status, page],
    queryFn: () => api(side === 'admin' ? '/admin/orders' : '/orders', { query: { status, page } }),
  });

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Orders</h1>
      <div role="tablist" className="flex flex-wrap gap-2">
        {Object.entries(FILTERS[side]).map(([k, v]) => (
          <button key={v} role="tab" type="button" aria-selected={status === k} onClick={() => { setStatus(k); setPage(1); }}
            className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${status === k ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>{v}</button>
        ))}
      </div>
      {isPending ? <PageSpinner /> : data.items.length === 0 ? (
        <EmptyState title="No orders here" action={side === 'brand' ? <Link to="/creators" className="btn-primary">Find a creator</Link> : null}>
          {side === 'creator' ? 'New order requests show up here.' : null}
        </EmptyState>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-muted"><tr>
              <th className="px-4 py-3 font-semibold">Order</th>
              <th className="px-4 py-3 font-semibold">{side === 'creator' ? 'Brand' : 'Creator'}</th>
              <th className="px-4 py-3 font-semibold">{side === 'creator' ? 'You earn' : 'Total'}</th>
              <th className="px-4 py-3 font-semibold">Due</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr></thead>
            <tbody>
              {data.items.map((o) => (
                <tr key={o._id} className="border-t border-[#F4F4F7] hover:bg-soft">
                  <td className="px-4 py-3">
                    <Link to={`/${side}/orders/${o._id}`} className="font-semibold text-ink hover:text-brand">{o.package.title}</Link>
                    <div className="text-xs text-muted">{o.number} · {PLATFORM_LABELS[o.package.platform]}</div>
                  </td>
                  <td className="px-4 py-3">{side === 'creator' ? (o.brandProfile?.companyName || 'Brand') : (o.creator?.displayName || '')}{side === 'admin' && <div className="text-xs text-muted">{o.brandProfile?.companyName}</div>}</td>
                  <td className="px-4 py-3 font-semibold">{formatBDT(side === 'creator' ? o.creatorPayout : o.total)}</td>
                  <td className="px-4 py-3 text-muted">{o.status === 'pending_acceptance' && o.acceptBy ? `Respond in ${timeLeft(o.acceptBy)}` : formatDate(o.dueAt)}</td>
                  <td className="px-4 py-3"><StatusBadge status={o.status} side={side} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data?.pages > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-3">
          <button type="button" className="btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="text-sm text-muted">Page {page} of {data.pages}</span>
          <button type="button" className="btn-outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}
    </div>
  );
}
