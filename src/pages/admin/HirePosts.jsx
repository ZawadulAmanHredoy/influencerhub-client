import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { POST_STATUS, Badge } from '../../lib/hire';
import { EmptyState, ErrorState, FilterPills, PageHeader, PageSkeleton, Spinner } from '../../components/ui';
import { Icon } from '../../components/icons';

const FILTERS = [['', 'All but deleted'], ...Object.entries(POST_STATUS).map(([k, v]) => [k, v.label])];

/** Every brand's hire posts, with deposits and how many places were hired or refunded. */
export default function AdminHirePosts() {
  const [status, setStatus] = useState('');
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ['admin-hire-posts', status],
    queryFn: () => api('/admin/hire-posts', { query: status ? { status } : {} }),
    placeholderData: keepPreviousData,
  });
  if (isPending) return <PageSkeleton shape="list" />;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Hire posts" description="Brands’ fixed-price jobs and the deposits held for them." />
      <div className="flex flex-wrap items-center gap-3"><FilterPills label="Status" options={FILTERS} value={status} onChange={setStatus} />{isFetching && <Spinner className="h-4 w-4 text-brand-fg" />}</div>
      {isError && !data ? <ErrorState title="Could not load hire posts" onRetry={refetch} /> : !data.items.length ? (
        <EmptyState title="No hire posts" icon={<Icon name="briefcase" className="h-6 w-6" />}>{status ? 'None with this status.' : 'Brands haven’t posted any yet.'}</EmptyState>
      ) : (
        <ul className={`stagger flex flex-col divide-y divide-line transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
          {data.items.map((p) => (
            <li key={p._id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
              <span className="min-w-0 flex-[999_1_18rem]">
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1"><strong className="break-words">{p.title}</strong><Badge map={POST_STATUS} status={p.status} /></span>
                <span className="block text-sm text-muted">{p.brandProfile?.companyName || p.brandUser?.email || 'Brand'}{p.applyBy ? ` · applications close ${formatDate(p.applyBy)}` : ''}</span>
              </span>
              <dl className="flex flex-[1_1_16rem] flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
                <div className="flex flex-col-reverse"><dt>hired</dt><dd className="font-semibold text-ink tabular-nums">{p.hiredCount || 0} of {p.slots}{p.refundedSlots ? `, ${p.refundedSlots} refunded` : ''}</dd></div>
                <div className="flex flex-col-reverse"><dt>applicants</dt><dd className="font-semibold text-ink tabular-nums">{p.proposalCount || 0}</dd></div>
                <div className="flex flex-col-reverse"><dt>deposit</dt><dd className="font-display font-bold text-ink tabular-nums">{formatBDT(p.deposit)}</dd></div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
