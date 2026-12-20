import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { Badge, PROPOSAL_STATUS } from '../../lib/hire';
import { EmptyState, ErrorState, PageHeader, PageSkeleton } from '../../components/ui';
import { Icon } from '../../components/icons';

/** Hire posts the creator applied to, and where each application stands. A hired one links to its order. */
export default function Proposals() {
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['hire-posts', 'my-proposals'], queryFn: () => api('/hire-posts/proposals/mine') });
  if (isPending) return <PageSkeleton shape="list" />;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="My proposals" description="Hire posts you applied to. A brand that hires you starts an order."
        actions={<Link to="/creator/work" className="btn-primary"><Icon name="briefcase" />Find work</Link>} />
      {isError && !data ? <ErrorState title="Could not load your proposals" onRetry={refetch} /> : data.items.length === 0 ? (
        <EmptyState title="No proposals yet" icon={<Icon name="proposal" className="h-6 w-6" />} action={<Link to="/creator/work" className="btn-primary">Find work</Link>}>Apply to hire posts and track them here.</EmptyState>
      ) : (
        <ul className="stagger flex flex-col divide-y divide-line">
          {data.items.map((x) => (
            <li key={x._id}>
              <Link to={x.order ? `/creator/orders/${x.order._id}` : `/creator/work/${x.post?._id}`} className="group -mx-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl px-2 py-4 transition hover:bg-surface-2">
                <span className="min-w-0 flex-[999_1_18rem]">
                  <strong className="block break-words">{x.post?.title || 'Hire post'}</strong>
                  <span className="text-sm text-muted">{x.post?.brandProfile?.companyName || 'Brand'} · {formatBDT(x.post?.price)} · Sent {formatDate(x.createdAt)}</span>
                </span>
                <span className="flex items-center gap-3">
                  {x.order && <span className="text-sm font-semibold text-brand-fg">Open order</span>}
                  <Badge map={PROPOSAL_STATUS} status={x.status} />
                  <Icon name="chevronRight" className="h-5 w-5 text-muted transition motion-safe:group-hover:translate-x-0.5 group-hover:text-ink" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
