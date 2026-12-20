import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { api } from '../lib/api';
import { DIVISIONS, NICHES, PLATFORMS, PLATFORM_LABELS, LANGUAGES, limitText, nicheLabel } from '../lib/format';
import CreatorCard, { CREATOR_GRID, CreatorCardSkeleton } from '../components/CreatorCard';
import { EmptyState, ErrorState, NotForCreators, SignUpToBrowse, Spinner } from '../components/ui';
import { Icon } from '../components/icons';
import { FlipGroup } from '../components/motion';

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

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const get = (k) => params.get(k) || '';
  const query = Object.fromEntries(params.entries());

  const { account, creatorProfile, firebaseUser, loading } = useAuth();
  // The list is for brands, admins and visitors; a signed-in creator gets pointed to their dashboard, and no
  // request is sent for them.
  const isCreator = account?.role === 'creator';
  const { data, error, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ['creators', query],
    queryFn: () => api('/creators', { query }),
    placeholderData: keepPreviousData,
    enabled: !loading && Boolean(firebaseUser) && !isCreator,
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

  // Active filters as removable chips.
  const active = [
    get('q') && { key: 'q', label: `“${get('q')}”`, clear: { q: '' } },
    get('platform') && { key: 'platform', label: PLATFORM_LABELS[get('platform')] || get('platform'), clear: { platform: '' } },
    get('niche') && { key: 'niche', label: nicheLabel(get('niche')), clear: { niche: '' } },
    priceIdx > 0 && { key: 'price', label: PRICE_PRESETS[priceIdx].label, clear: { minPrice: '', maxPrice: '' } },
    followerIdx > 0 && { key: 'followers', label: `${FOLLOWER_PRESETS[followerIdx].label} followers`, clear: { minFollowers: '', maxFollowers: '' } },
    get('division') && { key: 'division', label: get('division'), clear: { division: '' } },
    get('language') && { key: 'language', label: get('language'), clear: { language: '' } },
  ].filter(Boolean);
  const filterCount = active.filter((a) => a.key !== 'q').length;

  const select = (label, key, options) => (
    <label className="flex min-w-0 flex-col text-sm font-semibold text-ink-2">{label}
      <select className="input mt-1.5" value={get(key)} onChange={(e) => set({ [key]: e.target.value })}>{options}</select>
    </label>
  );

  const filters = (
    <div className="flex flex-col gap-4">
      {select('Platform', 'platform', [<option key="" value="">Any platform</option>, ...PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)])}
      {select('Category', 'niche', [<option key="" value="">Any category</option>, ...NICHES.map((n) => <option key={n} value={n}>{nicheLabel(n)}</option>)])}
      <label className="flex min-w-0 flex-col text-sm font-semibold text-ink-2">Price
        <select className="input mt-1.5" value={priceIdx} onChange={(e) => { const p = PRICE_PRESETS[e.target.value]; set({ minPrice: p.min, maxPrice: p.max }); }}>
          {PRICE_PRESETS.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
        </select>
      </label>
      <label className="flex min-w-0 flex-col text-sm font-semibold text-ink-2">Followers
        <select className="input mt-1.5" value={followerIdx} onChange={(e) => { const p = FOLLOWER_PRESETS[e.target.value]; set({ minFollowers: p.min, maxFollowers: p.max }); }}>
          {FOLLOWER_PRESETS.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
        </select>
      </label>
      {select('Location', 'division', [<option key="" value="">Anywhere in Bangladesh</option>, ...DIVISIONS.map((d) => <option key={d} value={d}>{d}</option>)])}
      {select('Language', 'language', [<option key="" value="">Any language</option>, ...LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)])}
    </div>
  );

  const count = data ? (data.total ?? data.items.length) : 0;
  // A brand's plan shows its top creators (plus any who applied to its posts); the server sends the plan and how
  // many more creators match beyond it. Admins get neither.
  const plan = data?.plan ?? null;
  const locked = data?.locked ?? 0;

  if (isCreator) return <NotForCreators ownSlug={creatorProfile?.slug} />;
  // Logged-out visitors see the top creators on the landing page; the full list needs a brand account.
  if (!loading && !firebaseUser) return <SignUpToBrowse />;

  return (
    <div className="page py-[clamp(1.75rem,4vw,3rem)]">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <h1 className="text-h1 font-bold">Browse creators</h1>
          {plan && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
              <span className="chip bg-brand-tint text-brand-fg">{plan.name} plan</span>
              <span>{limitText(plan.visibleCreators, 'creator', 'creators')} shown</span>
              <Link to="/brand/billing" className="link font-semibold">Change plan</Link>
            </p>
          )}
        </div>
        <p className="text-muted">Fixed prices in taka. Your payment is held until you approve the content.</p>
      </header>

      <form role="search" aria-label="Search creators" className="mt-6 flex w-full max-w-[44rem] gap-2" onSubmit={(e) => { e.preventDefault(); set({ q: new FormData(e.currentTarget).get('q') }); }}>
        <label htmlFor="q" className="sr-only">Search by name or handle</label>
        <span className="relative min-w-0 flex-1">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-subtle" />
          <input id="q" name="q" defaultValue={get('q')} key={get('q')} placeholder="Name or handle" className="input pl-11" />
        </span>
        <button type="submit" className="btn-dark">Search</button>
      </form>

      <div className="mt-[clamp(1.5rem,3vw,2rem)] grid gap-[clamp(1.25rem,3vw,2rem)] lg:grid-cols-[minmax(13rem,16rem)_minmax(0,1fr)]">
        <aside aria-label="Filters" className="min-w-0">
          <button type="button" className="btn-outline w-full justify-between lg:hidden" aria-expanded={filtersOpen} aria-controls="filters" onClick={() => setFiltersOpen((o) => !o)}>
            <span className="flex items-center gap-2">
              <Icon name="filter" className="h-5 w-5" />
              Filters{filterCount > 0 && <span className="chip bg-brand text-on-brand">{filterCount}</span>}
            </span>
            <Icon name="chevronDown" className={`h-5 w-5 transition-transform duration-300 ease-out-expo ${filtersOpen ? 'rotate-180' : ''}`} />
          </button>
          <div id="filters" className={`${filtersOpen ? 'block' : 'hidden'} card mt-3 p-4 lg:sticky lg:top-24 lg:mt-0 lg:block lg:p-5`}>
            <h2 className="mb-4 hidden font-display text-h3 font-bold lg:block">Filters</h2>
            {filters}
            {filterCount > 0 && <button type="button" className="btn-ghost mt-4 w-full" onClick={() => setParams(get('q') ? { q: get('q') } : {})}>Clear filters</button>}
          </div>
        </aside>

        <section aria-label="Results" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex min-h-11 items-center gap-2 font-medium text-ink-2" aria-live="polite">
              {data ? `${count} creator${count === 1 ? '' : 's'}` : ''}
              {isFetching && <Spinner className="h-4 w-4 text-brand-fg" />}
            </p>
            <label className="flex items-center gap-2 text-sm font-semibold text-ink-2">Sort by
              <select className="input w-auto" value={get('sort') || 'newest'} onChange={(e) => set({ sort: e.target.value === 'newest' ? '' : e.target.value })}>
                {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>

          {active.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Active filters">
              {active.map((a) => (
                <li key={a.key}>
                  <button type="button" onClick={() => set(a.clear)} className="group inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent-soft px-3.5 text-sm font-semibold text-accent-fg transition hover:bg-accent-tint">
                    {a.label}
                    <Icon name="close" className="h-4 w-4 transition-transform group-hover:rotate-90" />
                    <span className="sr-only">Remove filter</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className={`mt-5 transition-opacity ${isFetching && data ? 'opacity-60' : ''}`}>
            {isError && !data ? (
              error?.status === 403
                ? <ErrorState title="This account can’t see the creator list" onRetry={refetch}>The server turned this request away for your account. Try logging out and back in. If it keeps happening, contact our team.</ErrorState>
                : <ErrorState title="Could not load creators" onRetry={refetch}>{error?.status === 0 ? error.message : 'Please try again in a moment.'}</ErrorState>
            ) : isPending ? (
              <div className={CREATOR_GRID} role="status"><span className="sr-only">Loading creators</span>{Array.from({ length: 6 }, (_, i) => <CreatorCardSkeleton key={i} />)}</div>
            ) : data.items.length === 0 ? (
              active.length > 0 ? (
                <EmptyState title="No creators match" icon={<Icon name="search" className="h-6 w-6" />} action={<button type="button" className="btn-outline" onClick={() => setParams({})}>Clear filters</button>}>Try fewer filters, another search or a wider price range.</EmptyState>
              ) : (
                <EmptyState title="No creators yet" icon={<Icon name="users" className="h-6 w-6" />}>Creators are joining now. Check back soon.</EmptyState>
              )
            ) : (
              <FlipGroup flipKey={data.items.map((c) => c._id).join()} className={CREATOR_GRID}>{data.items.map((c) => <div key={c._id} data-flip={c._id} className="grid min-w-0"><CreatorCard c={c} /></div>)}</FlipGroup>
            )}
            {locked > 0 && (!data?.pages || page >= data.pages) && <LockedCreators count={locked} plan={plan} />}
          </div>

          {data?.pages > 1 && (
            <nav aria-label="Pages" className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button type="button" className="btn-outline" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}><Icon name="arrowLeft" />Previous</button>
              <span className="text-sm text-muted tabular-nums">Page {page} of {data.pages}</span>
              <button type="button" className="btn-outline" disabled={page >= data.pages} onClick={() => set({ page: String(page + 1) })}>Next<Icon name="arrowRight" /></button>
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}

/**
 * More creators match than the brand's plan shows: blurred placeholder cards under a short note, with the way to
 * upgrade and the free way round it (creators who apply to a hire post are always shown).
 */
function LockedCreators({ count, plan }) {
  return (
    <section aria-label="More creators on other plans" className="relative mt-5 overflow-hidden rounded-2xl">
      <div aria-hidden="true" className={`${CREATOR_GRID} pointer-events-none blur-[6px] select-none`}>
        {Array.from({ length: Math.min(4, count) }, (_, i) => <div key={i} className="card h-[clamp(14rem,30vw,18rem)] bg-gradient-to-b from-brand-tint to-surface" />)}
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-canvas/60 p-[clamp(1rem,4vw,1.5rem)]">
        <div className="card flex max-w-[28rem] animate-rise flex-col items-center gap-3 p-[clamp(1.25rem,4vw,1.75rem)] text-center shadow-lg">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-brand text-on-brand"><Icon name="lock" className="h-6 w-6" /></span>
          <h2 className="font-display text-h3 font-bold">{count} more creator{count === 1 ? '' : 's'} match your search</h2>
          <p className="text-sm text-muted">Your {plan?.name || 'current'} plan shows {limitText(plan?.visibleCreators ?? 10, 'creator', 'creators').toLowerCase()}. Creators who apply to your hire posts are always shown.</p>
          <div className="mt-1 flex flex-wrap justify-center gap-3">
            <Link to="/brand/billing" className="btn-primary">See plans</Link>
            <Link to="/brand/hire-posts/new" className="btn-outline">Post a hire instead</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
