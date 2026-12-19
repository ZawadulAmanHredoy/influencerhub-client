import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT, INDUSTRY_LABELS, platformList } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { Badge, POST_STATUS } from '../../lib/hire';
import { EmptyState, PageSpinner } from '../../components/ui';

export default function HirePosts() {
  const { data, isPending, isError } = useQuery({ queryKey: ['hire-posts', 'mine'], queryFn: () => api('/hire-posts/mine') });
  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Hire posts</h1>
          <p className="text-muted">Post a fixed-price job, let creators apply, and hire one or more of them.</p>
        </div>
        <Link to="/brand/hire-posts/new" className="btn-primary">Post a hire</Link>
      </div>
      {isPending ? <PageSpinner /> : isError ? <EmptyState title="Could not load your posts">Please try again in a moment.</EmptyState> : data.items.length === 0 ? (
        <EmptyState title="No hire posts yet" action={<Link to="/brand/hire-posts/new" className="btn-primary">Post a hire</Link>}>
          Describe the videos you need and set a budget. Creators apply, and you pick who to hire.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.items.map((p) => (
            <li key={p._id}>
              <Link to={`/brand/hire-posts/${p._id}`} className="card flex flex-wrap items-center justify-between gap-4 p-5 hover:bg-soft">
                <div className="min-w-0 flex-[999_1_360px]">
                  <div className="flex flex-wrap items-center gap-3"><strong className="text-lg">{p.title}</strong><Badge map={POST_STATUS} status={p.status} /></div>
                  <p className="mt-1 text-sm text-muted">{INDUSTRY_LABELS[p.industry]} · {platformList(p.platforms)} · Applications close {formatDate(p.applyBy)}</p>
                </div>
                <div className="flex flex-[1_1_220px] flex-wrap gap-6 text-sm">
                  <span><strong className="block text-lg">{p.proposalCount}</strong>applicants</span>
                  <span><strong className="block text-lg">{p.hiredCount} of {p.slots}</strong>hired</span>
                  <span><strong className="block text-lg">{formatBDT(p.price)}</strong>per creator</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
