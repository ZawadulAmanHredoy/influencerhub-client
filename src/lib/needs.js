import { useQuery } from '@tanstack/react-query';
import { api } from './api';

/**
 * Orders that are waiting on this role. The status lists match the filters the orders page already offers,
 * and the query key matches the orders list, so both share one cache entry.
 */
export const NEEDS_YOU = {
  brand: 'delivered,awaiting_payment',
  creator: 'pending_acceptance,revision_requested',
  admin: 'disputed',
};

/** Orders whose money is held by InfluencerHub (paid, not yet released or returned). */
export const HELD = 'pending_acceptance,in_progress,revision_requested,delivered,disputed';

/** Keeps only orders in one of the comma-separated statuses, in case the server returns more. */
export const only = (items, status) => (status ? items.filter((o) => status.split(',').includes(o.status)) : items);

export function useOrdersWith(role, status, options = {}) {
  return useQuery({
    queryKey: ['orders', role, status, 1],
    queryFn: () => api(role === 'admin' ? '/admin/orders' : '/orders', { query: { status } }),
    ...options,
  });
}

/** count is the number of orders; label adds "+" when only the first page is known. */
export function countOf(data) {
  if (!data) return { count: 0, label: '0', partial: false };
  const count = data.total ?? data.items.length;
  const partial = data.total == null && data.pages > 1;
  return { count, label: partial ? `${count}+` : String(count), partial };
}

export function useNeedsYou(role) {
  const q = useOrdersWith(role, NEEDS_YOU[role], { refetchInterval: 60000 });
  return { ...q, ...countOf(q.data) };
}
