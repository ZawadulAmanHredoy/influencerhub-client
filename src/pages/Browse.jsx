import { Link, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { limitText } from './Pricing';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { api } from '../lib/api';
import { DIVISIONS, NICHES, PLATFORMS, PLATFORM_LABELS, LANGUAGES, nicheLabel } from '../lib/format';
import CreatorCard from '../components/CreatorCard';
import { EmptyState, Spinner } from '../components/ui';

const PRICE_PRESETS = [
  { label: 'Any price', min: '', max: '' },
  { label: 'Under ৳5,000', min: '', max: '5000' },
  { label: '৳5,000 to ৳20,000', min: '5000', max: '20000' },
  { label: '৳20,000 to ৳50,000', min: '20000', max: '50000' },
  { label: 'Over ৳50,000', min: '50000', max: '' },
];
const FOLLOWER_PRESETS = [
  { label: 'Any size', min: '', max: '' },
  { label: 'Under 10K', min: '', max: '10000' },
  { label: '10K to 100K', min: '10000', max: '100000' },
  { label: '100K to 1M', min: '100000', max: '1000000' },
  { label: 'Over 1M', min: '1000000', max: '' },
];
const SORTS = { newest: 'Newest', price_asc: 'Price: low to high', price_desc: 'Price: high to low', rating: 'Top rated', followers: 'Most followers' };

function BrowseGate({ firebaseUser, account, loading }) {
  if (loading) return <div className="flex justify-center py-16 text-brand"><Spinner className="h-8 w-8" /></div>;
  const creator = account?.role === 'creator';
  return (
    <div className="mx-auto max-w-xl px-6 py-16">
      <EmptyState
        title={creator ? 'Browsing creators is for brands' : 'Log in as a brand to browse creators'}
        action={creator
          ? <Link to="/creator/work" className="btn-primary">Find hire posts</Link>
          : <div className="flex flex-wrap justify-center gap-3"><Link to="/login" state={{ from: '/creators' }} className="btn-primary">Log in</Link><Link to="/signup?role=brand" className="btn-outline">Create a brand account</Link></div>}
      >
        {creator ? 'Creators find work on hire posts from brands.' : firebaseUser ? 'Choose the brand role to see creators.' : 'A free brand account shows 10 creators. Paid plans show more.'}
      </EmptyState>
    </div>
  );
}

export default function Browse() {
  const { firebaseUser, account, loading } = useAuth();
  const allowed = !!firebaseUser && ['brand', 'admin'].includes(account?.role);
  if (!allowed) return <BrowseGate firebaseUser={firebaseUser} account={account} loading={loading} />;
  return <BrowseList />;
}

function BrowseList() {
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) || '';
  const query = Object.fromEntries(params.entries());

  const { data, isPending, isError, isFetching } = useQuery({
    queryKey: ['creators', query],
    queryFn: () => api('/creators', { query }),
    placeholderData: keepPreviousData,
  });

  function set(updates) {
    const next = new URLSearchParams(params);
    Object.entries(updates).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in updates)) next.delete('page');
    setParams(next);
  }

  const priceIdx = Math.max(0, PRICE_PRESETS.findIndex((p) => p.min === get('minPrice') && p.max === get('maxPrice')));
  const followerIdx = Math.max(0, FOLLOWER_PRESETS.findIndex((p) => p.min === get('minFollowers') && p.max === get('maxFollowers')));
  const page = Number(get('page') || 1);

  const select = (label, key, options) => (
    <label className="flex flex-col text-sm font-semibold text-ink-2">{label}
      <select className="input mt-1.5" value={get(key)} onChange={(e) => set({ [key]: e.target.value })}>{options}</select>
    </label>
  );

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold md:text-4xl">Browse creators</h1>
        {data?.plan && (
          <p className="text-sm text-muted"><span className="chip mr-2 bg-brand-tint text-brand-dark">{data.plan.name} plan</span>{limitText(data.plan.visibleCreators, 'creator', 'creators')} shown · <Link to="/brand/billing" className="font-semibold text-brand">Change plan</Link></p>
        )}
      </div>

      <form role="search" className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-line bg-soft p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => { e.preventDefault(); set({ q: new FormData(e.currentTarget).get('q') }); }}>
        <label className="flex flex-col text-sm font-semibold text-ink-2 sm:col-span-2">Search
          <span className="mt-1.5 flex gap-2">
            <input name="q" defaultValue={get('q')} key={get('q')} placeholder="Name or handle" className="input" />
            <button type="submit" className="btn-dark">Search</button>
          </span>
        </label>
        {select('Platform', 'platform', [<option key="" value="">Any platform</option>, ...PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)])}
        {select('Category', 'niche', [<option key="" value="">Any category</option>, ...NICHES.map((n) => <option key={n} value={n}>{nicheLabel(n)}</option>)])}
        <label className="flex flex-col text-sm font-semibold text-ink-2">Price
          <select className="input mt-1.5" value={priceIdx} onChange={(e) => { const p = PRICE_PRESETS[e.target.value]; set({ minPrice: p.min, maxPrice: p.max }); }}>
            {PRICE_PRESETS.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col text-sm font-semibold text-ink-2">Followers
          <select className="input mt-1.5" value={followerIdx} onChange={(e) => { const p = FOLLOWER_PRESETS[e.target.value]; set({ minFollowers: p.min, maxFollowers: p.max }); }}>
            {FOLLOWER_PRESETS.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
          </select>
        </label>
        {select('Location', 'division', [<option key="" value="">Anywhere in Bangladesh</option>, ...DIVISIONS.map((d) => <option key={d} value={d}>{d}</option>)])}
        {select('Language', 'language', [<option key="" value="">Any language</option>, ...LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)])}
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="flex items-center gap-2 text-muted" aria-live="polite">
          {data ? `${data.total} creator${data.total === 1 ? '' : 's'}` : ''}
          {isFetching && <Spinner className="h-4 w-4" />}
        </p>
        <label className="flex items-center gap-2 text-sm font-semibold text-ink-2">Sort by
          <select className="input w-auto" value={get('sort') || 'newest'} onChange={(e) => set({ sort: e.target.value === 'newest' ? '' : e.target.value })}>
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>

      <div className="mt-5">
        {isError ? (
          <EmptyState title="Could not load creators">Please try again in a moment.</EmptyState>
        ) : isPending ? (
          <div className="flex justify-center py-16 text-brand"><Spinner className="h-8 w-8" /></div>
        ) : data.items.length === 0 ? (
          <EmptyState title="No creators match" action={<button type="button" className="btn-outline" onClick={() => setParams({})}>Clear filters</button>}>Try fewer filters or a wider price range.</EmptyState>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
            {data.items.map((c) => <CreatorCard key={c._id} c={c} />)}
          </div>
        )}
        {data?.locked > 0 && (
          <div className="relative mt-5 overflow-hidden rounded-2xl">
            <div aria-hidden="true" className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5 blur-sm select-none">
              {Array.from({ length: Math.min(4, data.locked) }, (_, i) => (
                <div key={i} className="card h-64 bg-gradient-to-b from-brand-tint to-white" />
              ))}
            </div>
            <div className="absolute inset-0 flex items-center justify-center bg-white/60 p-6">
              <div className="card max-w-md p-6 text-center shadow-lg">
                <h2 className="text-xl font-bold">{data.locked} more creator{data.locked === 1 ? '' : 's'} match your search</h2>
                <p className="mt-2 text-muted">Your {data.plan?.name || 'current'} plan shows {limitText(data.plan?.visibleCreators ?? 10, 'creator', 'creators').toLowerCase()}. Creators who apply to your hire posts are always shown.</p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <Link to="/brand/billing" className="btn-primary">See plans</Link>
                  <Link to="/brand/hire-posts/new" className="btn-outline">Post a hire instead</Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {data?.pages > 1 && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-3">
          <button type="button" className="btn-outline" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>Previous</button>
          <span className="text-sm text-muted">Page {page} of {data.pages}</span>
          <button type="button" className="btn-outline" disabled={page >= data.pages} onClick={() => set({ page: String(page + 1) })}>Next</button>
        </nav>
      )}
    </div>
  );
}
