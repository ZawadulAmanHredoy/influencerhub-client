import { Link, useSearchParams } from 'react-router';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT, INDUSTRIES, INDUSTRY_LABELS, PLATFORMS, PLATFORM_LABELS, VIDEO_LENGTHS, VIDEO_LENGTH_LABELS, platformList } from '../../lib/format';
import { timeAgo } from '../../lib/hire';
import { EmptyState, Spinner } from '../../components/ui';

const BUDGETS = [
  { label: 'Any', min: '', max: '' },
  { label: 'Under ৳3,000', min: '', max: '2999' },
  { label: '৳3,000 to ৳10,000', min: '3000', max: '10000' },
  { label: 'Over ৳10,000', min: '10001', max: '' },
];

export default function FindWork() {
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) || '';
  const query = Object.fromEntries(params.entries());
  const { data, isPending, isError, isFetching } = useQuery({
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
  const industry = get('industry');
  const page = Number(get('page') || 1);

  return (
    <div className="flex max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Find work</h1>
          <p className="text-muted">Brands have already deposited the budget for every post here.</p>
        </div>
        <Link to="/creator/proposals" className="btn-outline">My proposals</Link>
      </div>

      <form role="search" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]" onSubmit={(e) => { e.preventDefault(); set({ q: new FormData(e.currentTarget).get('q') }); }}>
        <label className="flex flex-col text-sm font-semibold text-ink-2">Search posts
          <span className="mt-1.5 flex gap-2"><input name="q" key={get('q')} defaultValue={get('q')} className="input" placeholder="e.g. skincare, Eid, unboxing" /><button type="submit" className="btn-dark">Search</button></span>
        </label>
        <label className="flex flex-col text-sm font-semibold text-ink-2">Platform
          <select className="input mt-1.5" value={get('platform')} onChange={(e) => set({ platform: e.target.value })}>
            <option value="">Any</option>{PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)}
          </select>
        </label>
        <label className="flex flex-col text-sm font-semibold text-ink-2">Budget per creator
          <select className="input mt-1.5" value={budgetIdx} onChange={(e) => { const b = BUDGETS[e.target.value]; set({ minPrice: b.min, maxPrice: b.max }); }}>
            {BUDGETS.map((b, i) => <option key={b.label} value={i}>{b.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col text-sm font-semibold text-ink-2">Video length
          <select className="input mt-1.5" value={get('videoLength')} onChange={(e) => set({ videoLength: e.target.value })}>
            <option value="">Any</option>{VIDEO_LENGTHS.map((v) => <option key={v} value={v}>{VIDEO_LENGTH_LABELS[v]}</option>)}
          </select>
        </label>
      </form>

      <div role="group" aria-label="Industry" className="flex flex-wrap gap-2">
        {['', ...INDUSTRIES].map((i) => (
          <button key={i || 'all'} type="button" aria-pressed={industry === i} onClick={() => set({ industry: i })}
            className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${industry === i ? 'border-ink bg-ink text-white' : 'border-[#DADAE3] bg-white hover:bg-soft'}`}>
            {i ? INDUSTRY_LABELS[i] : 'All'}
          </button>
        ))}
      </div>

      <p className="flex items-center gap-2 text-sm text-muted" aria-live="polite">{data ? `${data.total} open post${data.total === 1 ? '' : 's'}` : ''}{isFetching && <Spinner className="h-4 w-4" />}</p>

      {isError ? <EmptyState title="Could not load hire posts">Please try again in a moment.</EmptyState> : isPending ? (
        <div className="flex justify-center py-16 text-brand"><Spinner className="h-8 w-8" /></div>
      ) : data.items.length === 0 ? (
        <EmptyState title="No posts match" action={<button type="button" className="btn-outline" onClick={() => setParams({})}>Clear filters</button>}>New posts appear here as brands publish them.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {data.items.map((p) => (
            <li key={p._id}>
              <Link to={`/creator/work/${p._id}`} className="card flex flex-wrap items-center gap-x-6 gap-y-4 p-5 hover:bg-soft md:p-6">
                <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-2">
                  <span className="text-[13px] text-muted">{p.brandProfile?.companyName || 'Brand'} · Posted {timeAgo(p.createdAt)}</span>
                  <strong className="font-display text-xl">{p.title}</strong>
                  <span className="text-sm leading-relaxed text-ink-2">{p.description}{p.description.length >= 280 ? '…' : ''}</span>
                  <div className="flex flex-wrap gap-2">
                    <span className="chip bg-brand-tint text-brand-dark">{INDUSTRY_LABELS[p.industry]}</span>
                    <span className="chip border border-line bg-soft text-ink-2">{platformList(p.platforms)}</span>
                    <span className="chip border border-line bg-soft text-ink-2">{p.videoCount} video{p.videoCount > 1 ? 's' : ''} · {VIDEO_LENGTH_LABELS[p.videoLength]}</span>
                    {p.applied && <span className="chip bg-[#E3F5EC] text-[#13603F]">Applied</span>}
                  </div>
                </div>
                <div className="flex flex-[1_1_180px] flex-col gap-0.5">
                  <span className="text-[13px] text-muted">Fixed price per creator</span>
                  <span className="font-display text-2xl font-bold">{formatBDT(p.price)}</span>
                  <span className="text-[13px] font-semibold text-ok">Budget deposited</span>
                  <span className="text-[13px] text-muted">{p.slots} wanted · {p.proposals} proposals</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data?.pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-center gap-3">
          <button type="button" className="btn-outline" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>Previous</button>
          <span className="text-sm text-muted">Page {page} of {data.pages}</span>
          <button type="button" className="btn-outline" disabled={page >= data.pages} onClick={() => set({ page: String(page + 1) })}>Next</button>
        </nav>
      )}
    </div>
  );
}
