import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { Badge, PROPOSAL_STATUS } from '../../lib/hire';
import { EmptyState, PageSpinner } from '../../components/ui';

export default function Proposals() {
  const { data, isPending, isError } = useQuery({ queryKey: ['hire-posts', 'my-proposals'], queryFn: () => api('/hire-posts/proposals/mine') });
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold">My proposals</h1>
        <Link to="/creator/work" className="btn-primary">Find work</Link>
      </div>
      {isPending ? <PageSpinner /> : isError ? <EmptyState title="Could not load proposals">Please try again in a moment.</EmptyState> : data.items.length === 0 ? (
        <EmptyState title="No proposals yet" action={<Link to="/creator/work" className="btn-primary">Find work</Link>}>Apply to hire posts and track them here.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.items.map((x) => (
            <li key={x._id}>
              <Link to={x.order ? `/creator/orders/${x.order._id}` : `/creator/work/${x.post?._id}`} className="card flex flex-wrap items-center justify-between gap-4 p-5 hover:bg-soft">
                <span className="min-w-0">
                  <strong className="block text-[17px]">{x.post?.title}</strong>
                  <span className="text-sm text-muted">{x.post?.brandProfile?.companyName || 'Brand'} · {formatBDT(x.post?.price)} · Sent {formatDate(x.createdAt)}</span>
                </span>
                <span className="flex items-center gap-3">
                  {x.order && <span className="text-sm font-semibold text-brand">Open order</span>}
                  <Badge map={PROPOSAL_STATUS} status={x.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
