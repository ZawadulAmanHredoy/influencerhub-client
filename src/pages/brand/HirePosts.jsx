import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT, INDUSTRY_LABELS, platformList } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { Badge, POST_STATUS } from '../../lib/hire';
import { EmptyState, ErrorState, PageHeader, PageSkeleton } from '../../components/ui';
import { Icon } from '../../components/icons';

/** A brand's hire posts: fixed-price jobs creators apply to. */
export default function HirePosts() {
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['hire-posts', 'mine'], queryFn: () => api('/hire-posts/mine') });
  if (isPending) return <PageSkeleton shape="list" />;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Hire posts" description="Post a fixed-price job, let creators apply, and hire one or more of them."
        actions={<Link to="/brand/hire-posts/new" className="btn-primary"><Icon name="plus" />Post a hire</Link>} />
      {isError && !data ? <ErrorState title="Could not load your hire posts" onRetry={refetch} /> : data.items.length === 0 ? (
        <EmptyState title="No hire posts yet" icon={<Icon name="briefcase" className="h-6 w-6" />} action={<Link to="/brand/hire-posts/new" className="btn-primary">Post a hire</Link>}>
          Describe the videos you need and set a budget. Creators apply, and you pick who to hire.
        </EmptyState>
      ) : (
        <ul className="stagger flex flex-col gap-3">
          {data.items.map((p) => (
            <li key={p._id}>
              <Link to={`/brand/hire-posts/${p._id}`} className="group card card-hover flex flex-wrap items-center justify-between gap-4 p-[clamp(1rem,3vw,1.25rem)]">
                <div className="min-w-0 flex-[999_1_20rem]">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5"><strong className="text-h3 break-words">{p.title}</strong><Badge map={POST_STATUS} status={p.status} /></div>
                  <p className="mt-1 text-sm text-muted">{[INDUSTRY_LABELS[p.industry], platformList(p.platforms), `Applications close ${formatDate(p.applyBy)}`].filter(Boolean).join(' · ')}</p>
                </div>
                <dl className="flex flex-[1_1_14rem] flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
                  <div className="flex flex-col-reverse"><dt>applicants</dt><dd className="font-display text-h3 font-bold text-ink tabular-nums">{p.proposalCount || 0}</dd></div>
                  <div className="flex flex-col-reverse"><dt>hired</dt><dd className="font-display text-h3 font-bold text-ink tabular-nums">{p.hiredCount || 0} of {p.slots}</dd></div>
                  <div className="flex flex-col-reverse"><dt>per creator</dt><dd className="font-display text-h3 font-bold text-ink tabular-nums">{formatBDT(p.price)}</dd></div>
                  <Icon name="chevronRight" className="ml-auto h-5 w-5 transition motion-safe:group-hover:translate-x-0.5 group-hover:text-ink" />
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
