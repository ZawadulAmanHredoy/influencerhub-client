import { Link, useSearchParams } from 'react-router';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT, INDUSTRIES, INDUSTRY_LABELS, PLATFORMS, PLATFORM_LABELS, VIDEO_LENGTHS, VIDEO_LENGTH_LABELS, platformList } from '../../lib/format';
import { timeAgo } from '../../lib/hire';
import { useAuth } from '../../auth/AuthProvider';
import { Alert, Badge, EmptyState, ErrorState, FilterPills, PageHeader, PlatformIcon, Skeleton, Spinner } from '../../components/ui';
import { Icon } from '../../components/icons';
import { FlipGroup } from '../../components/motion';

const BUDGETS = [
  { label: 'Any', min: '', max: '' },
  { label: 'Under ৳3,000', min: '', max: '2999' },
  { label: '৳3,000 to ৳10,000', min: '3000', max: '10000' },
  { label: 'Over ৳10,000', min: '10001', max: '' },
];

function PostSkeleton() {
  return (
    <div className="card flex flex-wrap gap-6 p-[clamp(1rem,3vw,1.5rem)]">
      <div className="flex min-w-0 flex-[999_1_20rem] flex-col gap-2.5"><Skeleton className="h-4 w-40" /><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><div className="flex gap-2"><Skeleton className="h-7 w-20 rounded-full" /><Skeleton className="h-7 w-28 rounded-full" /></div></div>
      <div className="flex flex-[1_1_10rem] flex-col gap-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-8 w-24" /><Skeleton className="h-4 w-24" /></div>
    </div>
  );
}

/** Open hire posts for creators, with filters kept in the address so Back and shared links keep them. */
export default function FindWork() {
  const { plan } = useAuth();
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) || '';
  const query = Object.fromEntries(params.entries());
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ['hire-posts', 'browse', query],
    queryFn: () => api('/hire-posts', { query }),
    placeholderData: keepPreviousData,
  });
  function set(updates) {
    const next = new URLSearchParams(params);
    Object.entries(updates).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in updates)) next.delete('page');
    setParams(next);
  }
  const budgetIdx = Math.max(0, BUDGETS.findIndex((b) => b.min === get('minPrice') && b.max === get('maxPrice')));
  const page = Number(get('page') || 1);
  const filtered = ['q', 'platform', 'minPrice', 'maxPrice', 'videoLength', 'industry'].some((k) => get(k));
  const select = (label, value, onChange, options) => (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-ink-2">{label}
      <select className="input" value={value} onChange={onChange}>{options}</select>
    </label>
  );

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Find work" description="Brands have already deposited the budget for every post here."
        actions={<Link to="/creator/proposals" className="btn-outline"><Icon name="proposal" />My proposals</Link>} />
      {plan && !plan.active && <Alert kind="warn">Your creator plan has ended, so you can look but not apply. <Link to="/creator/billing">Renew your plan</Link></Alert>}

      <div className="card flex flex-col gap-4 p-[clamp(1rem,3vw,1.25rem)]">
        <form role="search" aria-label="Search hire posts" className="flex gap-2" onSubmit={(e) => { e.preventDefault(); set({ q: new FormData(e.currentTarget).get('q') }); }}>
          <label htmlFor="wq" className="sr-only">Search posts</label>
          <span className="relative min-w-0 flex-1">
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-subtle" />
            <input id="wq" name="q" key={get('q')} defaultValue={get('q')} className="input pl-11" placeholder="For example skincare, Eid, unboxing" />
          </span>
          <button type="submit" className="btn-dark">Search</button>
        </form>
        <div className="grid gap-3 sm:grid-cols-3">
          {select('Platform', get('platform'), (e) => set({ platform: e.target.value }), [<option key="" value="">Any</option>, ...PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)])}
          {select('Budget per creator', budgetIdx, (e) => { const b = BUDGETS[e.target.value]; set({ minPrice: b.min, maxPrice: b.max }); }, BUDGETS.map((b, i) => <option key={b.label} value={i}>{b.label}</option>))}
          {select('Video length', get('videoLength'), (e) => set({ videoLength: e.target.value }), [<option key="" value="">Any</option>, ...VIDEO_LENGTHS.map((v) => <option key={v} value={v}>{VIDEO_LENGTH_LABELS[v]}</option>)])}
        </div>
        <FilterPills label="Industry" options={[['', 'All'], ...INDUSTRIES.map((i) => [i, INDUSTRY_LABELS[i]])]} value={get('industry')} onChange={(i) => set({ industry: i })} />
      </div>

      <p className="flex min-h-6 items-center gap-2 text-sm font-medium text-ink-2" aria-live="polite">{data ? `${data.total} open post${data.total === 1 ? '' : 's'}` : ''}{isFetching && <Spinner className="h-4 w-4 text-brand-fg" />}</p>

      <div className={`transition-opacity ${isFetching && data ? 'opacity-60' : ''}`}>
        {isError && !data ? <ErrorState title="Could not load hire posts" onRetry={refetch} /> : isPending ? (
          <div role="status" className="flex flex-col gap-3.5"><span className="sr-only">Loading hire posts</span><PostSkeleton /><PostSkeleton /><PostSkeleton /></div>
        ) : data.items.length === 0 ? (
          filtered
            ? <EmptyState title="No posts match" icon={<Icon name="search" className="h-6 w-6" />} action={<button type="button" className="btn-outline" onClick={() => setParams({})}>Clear filters</button>}>Try fewer filters or another search.</EmptyState>
            : <EmptyState title="No open posts right now" icon={<Icon name="briefcase" className="h-6 w-6" />}>New posts appear here as brands publish them.</EmptyState>
        ) : (
          <FlipGroup as="ul" flipKey={data.items.map((p) => p._id).join()} className="flex flex-col gap-3.5">
            {data.items.map((p) => (
              <li key={p._id} data-flip={p._id}>
                <Link to={`/creator/work/${p._id}`} className="group card card-hover flex flex-wrap items-start gap-x-6 gap-y-4 p-[clamp(1rem,3vw,1.5rem)]">
                  <div className="flex min-w-0 flex-[999_1_20rem] flex-col gap-2">
                    <span className="text-xs text-muted">{p.brandProfile?.companyName || 'Brand'} · Posted {timeAgo(p.createdAt)}</span>
                    <strong className="font-display text-h3 break-words transition-colors group-hover:text-brand-fg">{p.title}</strong>
                    <span className="line-clamp-3 text-sm leading-relaxed text-ink-2">{p.description}</span>
                    <div className="mt-1 flex flex-wrap gap-2">
                      <span className="chip bg-brand-tint text-brand-fg">{INDUSTRY_LABELS[p.industry] || p.industry}</span>
                      <span className="chip bg-surface-2 text-ink-2">{(p.platforms || []).map((x) => <PlatformIcon key={x} platform={x} decorative />)}{platformList(p.platforms)}</span>
                      <span className="chip bg-surface-2 text-ink-2"><Icon name="video" className="h-4 w-4" />{p.videoCount} video{p.videoCount > 1 ? 's' : ''} · {VIDEO_LENGTH_LABELS[p.videoLength]}</span>
                      {p.applied && <Badge tone="success">Applied</Badge>}
                    </div>
                  </div>
                  <div className="flex flex-[1_1_10rem] flex-col gap-0.5">
                    <span className="text-xs text-muted">Fixed price per creator</span>
                    <span className="font-display text-h2 font-extrabold tabular-nums">{formatBDT(p.price)}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-success-fg"><Icon name="lock" className="h-3.5 w-3.5" />Budget deposited</span>
                    <span className="text-xs text-muted">{p.slots} wanted · {p.proposals || 0} proposal{p.proposals === 1 ? '' : 's'}</span>
                  </div>
                </Link>
              </li>
            ))}
          </FlipGroup>
        )}
      </div>
      {data?.pages > 1 && (
        <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" className="btn-outline" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}><Icon name="arrowLeft" />Previous</button>
          <span className="text-sm text-muted tabular-nums">Page {page} of {data.pages}</span>
          <button type="button" className="btn-outline" disabled={page >= data.pages} onClick={() => set({ page: String(page + 1) })}>Next<Icon name="arrowRight" /></button>
        </nav>
      )}
    </div>
  );
}
