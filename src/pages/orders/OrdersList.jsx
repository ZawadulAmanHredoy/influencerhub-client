import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT, PLATFORM_LABELS } from '../../lib/format';
import { StatusBadge, formatDate, timeLeft } from '../../lib/orders';
import { EmptyState, ErrorState, FilterPills, PageHeader, PageSkeleton, PlatformIcon } from '../../components/ui';
import { Icon } from '../../components/icons';
import { FlipGroup } from '../../components/motion';

const FILTERS = {
  // Disputes get their own filter so a brand or creator with one open can find it.
  brand: { '': 'All', 'pending_acceptance,in_progress,revision_requested': 'Active', delivered: 'Needs approval', completed: 'Completed', disputed: 'In dispute', 'declined,expired,cancelled,refunded': 'Other' },
  creator: { '': 'All', pending_acceptance: 'New requests', 'in_progress,revision_requested': 'To do', delivered: 'Delivered', completed: 'Completed', disputed: 'In dispute', 'declined,expired,refunded': 'Other' },
  admin: { '': 'All', disputed: 'Disputes', 'pending_acceptance,in_progress,revision_requested,delivered': 'Active', completed: 'Completed', 'declined,expired,cancelled,refunded': 'Closed' },
};

export default function OrdersList({ side }) {
  const [status, setStatus] = useState(side === 'admin' ? 'disputed' : '');
  const [page, setPage] = useState(1);
  // The old list stays on screen while the next filter loads, so rows can glide to their new places.
  const { data, isPending, isFetching, isPlaceholderData, refetch } = useQuery({
    queryKey: ['orders', side, status, page],
    queryFn: () => api(side === 'admin' ? '/admin/orders' : '/orders', { query: { status, page } }),
    placeholderData: keepPreviousData,
  });
  const flipKey = data?.items?.map((o) => o._id).join() || '';

  const otherOf = (o) => (side === 'creator' ? (o.brandProfile?.companyName || 'Brand') : (o.creator?.displayName || ''));
  const amountOf = (o) => formatBDT(side === 'creator' ? o.creatorPayout : o.total);
  const dueOf = (o) => (o.status === 'pending_acceptance' && o.acceptBy ? `Respond in ${timeLeft(o.acceptBy)}` : formatDate(o.dueAt));
  const to = (o) => `/${side}/orders/${o._id}`;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={side === 'admin' ? 'Orders and disputes' : 'Orders'} />
      <FilterPills label="Filter orders" options={Object.entries(FILTERS[side])} value={status} onChange={(k) => { setStatus(k); setPage(1); }} />
      {isPending ? <PageSkeleton shape="rows" /> : !data ? <ErrorState title="Could not load orders" onRetry={refetch} /> : data.items.length === 0 ? (
        status ? (
          // A filter is on: say which, and offer the way back to every order.
          <EmptyState title={`No orders in “${FILTERS[side][status]}”`} action={<button type="button" className="btn-outline" onClick={() => { setStatus(''); setPage(1); }}>Show all orders</button>}>
            Orders move here as their status changes.
          </EmptyState>
        ) : (
          <EmptyState title="No orders yet" action={side === 'brand' ? <Link to="/creators" className="btn-primary">Find a creator</Link> : side === 'creator' ? <Link to="/creator/packages" className="btn-outline">Check your packages</Link> : null}>
            {side === 'brand' ? 'When you order a package from a creator, it shows up here.' : side === 'creator' ? 'When a brand orders one of your packages, the request shows up here.' : 'Orders show up here as brands place them.'}
          </EmptyState>
        )
      ) : (
        <div aria-busy={isFetching && isPlaceholderData} className={`transition-opacity duration-200 ${isFetching && isPlaceholderData ? 'opacity-60' : ''}`}>
          {/* Phones and small tablets: one card per order */}
          <FlipGroup as="ul" flipKey={flipKey} className="flex flex-col gap-3 md:hidden">
            {data.items.map((o) => (
              <li key={o._id} data-flip={o._id}>
                <Link to={to(o)} className="card card-hover flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold break-words">{o.package.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted"><PlatformIcon platform={o.package.platform} decorative className="h-3.5 w-3.5" />{o.number} · {PLATFORM_LABELS[o.package.platform]}</p>
                    </div>
                    <StatusBadge status={o.status} side={side} />
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 text-sm">
                    <div className="min-w-0"><dt className="text-xs text-muted">{side === 'creator' ? 'Brand' : 'Creator'}</dt><dd className="truncate font-medium">{otherOf(o)}{side === 'admin' && o.brandProfile?.companyName ? ` · ${o.brandProfile.companyName}` : ''}</dd></div>
                    <div className="min-w-0 text-right"><dt className="text-xs text-muted">{side === 'creator' ? 'You earn' : 'Total'}</dt><dd className="font-display text-base font-bold tabular-nums">{amountOf(o)}</dd></div>
                    <div className="col-span-2 min-w-0"><dt className="sr-only">Due</dt><dd className="text-muted">{dueOf(o)}</dd></div>
                  </dl>
                </Link>
              </li>
            ))}
          </FlipGroup>

          {/* From 768px: a table */}
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-2 text-xs tracking-wide text-muted uppercase"><tr>
                <th scope="col" className="px-5 py-3 font-semibold">Order</th>
                <th scope="col" className="px-5 py-3 font-semibold">{side === 'creator' ? 'Brand' : 'Creator'}</th>
                <th scope="col" className="px-5 py-3 text-right font-semibold">{side === 'creator' ? 'You earn' : 'Total'}</th>
                <th scope="col" className="px-5 py-3 font-semibold">Due</th>
                <th scope="col" className="px-5 py-3 font-semibold">Status</th>
              </tr></thead>
              <FlipGroup as="tbody" flipKey={flipKey}>
                {data.items.map((o) => (
                  <tr key={o._id} data-flip={o._id} className="group relative border-t border-line transition hover:bg-surface-2">
                    <td className="max-w-0 px-5 py-3.5 lg:w-[38%]">
                      <Link to={to(o)} className="block truncate font-semibold text-ink after:absolute after:inset-0 group-hover:text-accent-fg">{o.package.title}</Link>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted"><PlatformIcon platform={o.package.platform} decorative className="h-3.5 w-3.5" />{o.number} · {PLATFORM_LABELS[o.package.platform]}</div>
                    </td>
                    <td className="px-5 py-3.5">{otherOf(o)}{side === 'admin' && <div className="text-xs text-muted">{o.brandProfile?.companyName}</div>}</td>
                    <td className="px-5 py-3.5 text-right font-display text-base font-bold whitespace-nowrap tabular-nums">{amountOf(o)}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-muted">{dueOf(o)}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={o.status} side={side} /></td>
                  </tr>
                ))}
              </FlipGroup>
            </table>
          </div>
        </div>
      )}
      {data?.pages > 1 && (
        <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" className="btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="arrowLeft" />Previous</button>
          <span className="text-sm text-muted tabular-nums">Page {page} of {data.pages}</span>
          <button type="button" className="btn-outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next<Icon name="arrowRight" /></button>
        </nav>
      )}
    </div>
  );
}
