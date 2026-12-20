import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { POST_STATUS, Badge } from '../../lib/hire';
import CreatorCard, { CREATOR_GRID, CreatorCardSkeleton } from '../../components/CreatorCard';
import { useAuth } from '../../auth/AuthProvider';
import { formatBDT, limitText } from '../../lib/format';
import { StatusBadge, formatDate, statusLabel } from '../../lib/orders';
import { HELD, NEEDS_YOU, countOf, only, useOrdersWith } from '../../lib/needs';
import { Alert, AllClear, CardFooterLink, PageHeader, Skeleton } from '../../components/ui';
import { Icon } from '../../components/icons';
import { CountUp, useSpotlight } from '../../components/motion';

// The step each waiting order is waiting for, in the words its order page uses.
const NEXT_STEP = { delivered: 'Review the delivery', awaiting_payment: 'Finish your payment' };

const sum = (items) => items.reduce((n, o) => n + (o.total || 0), 0);

function Retry({ q, what }) {
  return <p className="text-sm text-danger-fg" role="alert">Could not load {what}. <button type="button" className="font-semibold underline" onClick={() => q.refetch()}>Try again</button></p>;
}

export default function BrandHome() {
  const { brandProfile: b, account, plan } = useAuth();
  // Hire posts still taking applicants (or waiting for their deposit), newest first.
  const postsQ = useQuery({ queryKey: ['hire-posts', 'mine'], queryFn: () => api('/hire-posts/mine') });
  const livePosts = (postsQ.data?.items || []).filter((p) => ['open', 'filled', 'awaiting_payment'].includes(p.status)).slice(0, 4);
  // The best-rated creators this brand's plan shows.
  const topQ = useQuery({ queryKey: ['creators', { sort: 'rating', limit: '8' }], queryFn: () => api('/creators', { query: { sort: 'rating', limit: 8 } }) });
  const incomplete = !b?.companyName;
  const recentQ = useOrdersWith('brand', '');
  const needsQ = useOrdersWith('brand', NEEDS_YOU.brand);
  const heldQ = useOrdersWith('brand', HELD);
  const recent = recentQ.data?.items.slice(0, 6) || [];
  const needs = countOf(needsQ.data);
  const held = countOf(heldQ.data);
  const heldTotal = heldQ.data ? sum(only(heldQ.data.items, HELD)) : 0;
  const needItems = needsQ.data ? only(needsQ.data.items, NEEDS_YOU.brand) : [];
  // Held orders with a due date come first, soonest first.
  const dueTime = (o) => (o.dueAt ? Date.parse(o.dueAt) : Number.MAX_SAFE_INTEGER);
  const heldItems = heldQ.data ? [...only(heldQ.data.items, HELD)].sort((a, b) => dueTime(a) - dueTime(b)) : [];
  const spot = useSpotlight();

  return (
    <div className="flex flex-col gap-[clamp(1.5rem,3vw,2.25rem)]">
      <PageHeader title={`Welcome${account?.name ? `, ${account.name.split(' ')[0]}` : ''}`}
        description={plan && <Link to="/brand/billing" className="chip bg-brand-tint text-brand-fg transition hover:bg-brand-soft">{plan.name} plan · {plan.visibleCreators === -1 ? 'all creators' : limitText(plan.visibleCreators, 'creator', 'creators').toLowerCase()}</Link>}
        actions={<><Link to="/brand/hire-posts/new" className="btn-primary"><Icon name="plus" />Post a hire</Link><Link to="/creators" className="btn-outline"><Icon name="search" />Find creators</Link></>} />
      {incomplete && <Alert kind="info">Add your company details so creators know who they are working with. <Link to="/brand/profile">Complete your profile</Link></Alert>}

      {/* First viewport: what is waiting on the brand, and how much money is held for their orders. */}
      <div className="grid gap-[clamp(1rem,2.5vw,1.5rem)] lg:grid-cols-[minmax(0,1.35fr)_minmax(17rem,1fr)]">
        <section aria-labelledby="needs" className="card flex min-w-0 flex-col p-[clamp(1.125rem,3vw,1.75rem)]">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="needs" className="text-h2 font-bold">Needs you</h2>
            {needs.count > 0 && <span className="font-display text-h2 font-extrabold text-brand-fg tabular-nums">{needs.label}</span>}
          </div>
          {needsQ.isPending ? (
            <div className="mt-4 flex flex-col gap-2" role="status"><span className="sr-only">Loading</span><Skeleton className="h-14" /><Skeleton className="h-14" /></div>
          ) : needsQ.isError && !needsQ.data ? <div className="mt-4"><Retry q={needsQ} what="orders that need you" /></div>
            : needs.count === 0 ? (
              <AllClear>Nothing needs you right now.</AllClear>
            ) : (
              <ul className="stagger mt-3 flex flex-col divide-y divide-line">
                {needItems.slice(0, 4).map((o) => (
                  <li key={o._id}>
                    <Link to={`/brand/orders/${o._id}`} className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-surface-2">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold break-words">{NEXT_STEP[o.status]}</span>
                        <span className="block truncate text-sm text-muted">{o.creator?.displayName} · {o.package.title}</span>
                      </span>
                      <span className="font-display font-bold tabular-nums">{formatBDT(o.total)}</span>
                      <Icon name="chevronRight" className="h-5 w-5 text-muted transition motion-safe:group-hover:translate-x-0.5 group-hover:text-ink" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          {needsQ.data && <CardFooterLink to="/brand/orders">{needs.count > 4 ? `See all ${needs.label} that need you` : 'All orders'}</CardFooterLink>}
        </section>

        {/* Both cards share the row's height on wide screens; content starts at the top and the footer link sits at the bottom. */}
        <section aria-labelledby="held" onPointerMove={spot} className="on-dark spotlight-light flex min-w-0 flex-col gap-5 rounded-2xl bg-sidebar p-[clamp(1.125rem,3vw,1.75rem)] text-white">
          <div>
            <div className="flex items-center gap-2 text-sidebar-text">
              <Icon name="lock" className="h-5 w-5 text-brand" />
              <h2 id="held" className="font-sans text-sm font-semibold">Held by InfluencerHub</h2>
            </div>
            {heldQ.isPending ? <Skeleton className="mt-3 h-12 w-40" />
              : heldQ.isError && !heldQ.data ? <div className="mt-3"><Retry q={heldQ} what="the held total" /></div> : (
                <>
                  <p className="mt-3 font-display text-[clamp(2.25rem,1.6rem+2.4vw,3.25rem)] leading-none font-extrabold tracking-[-0.03em] text-brand tabular-nums"><CountUp value={heldTotal} format={formatBDT} />{held.partial ? '+' : ''}</p>
                  <p className="mt-2 text-sm text-sidebar-text">
                    {held.count === 0 ? 'No payments are held right now.' : `For ${held.label} active order${held.count === 1 ? '' : 's'}. Creators are paid when you approve the work.`}
                  </p>
                  {held.partial && <p className="mt-1 text-xs text-sidebar-muted">Total of the first {heldQ.data.items.length} orders.</p>}
                </>
              )}
          </div>
          {heldItems.length > 0 && (
            <div className="-mt-2">
              <h3 className="text-xs font-semibold tracking-wide text-sidebar-muted uppercase">Due soonest</h3>
              <ul className="mt-1 flex flex-col">
                {heldItems.slice(0, 3).map((o) => (
                  <li key={o._id} className="border-b border-sidebar-line last:border-0">
                    <Link to={`/brand/orders/${o._id}`} className="group -mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-sidebar-2">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-white">{o.creator?.displayName || 'Creator'}</span>
                        <span className="block truncate text-xs text-sidebar-muted">{statusLabel(o.status, 'brand')}{o.dueAt ? ` · due ${formatDate(o.dueAt)}` : ''}</span>
                      </span>
                      <span className="font-display font-bold tabular-nums">{formatBDT(o.total)}</span>
                      <Icon name="chevronRight" className="h-4 w-4 text-sidebar-muted transition motion-safe:group-hover:translate-x-0.5 group-hover:text-white" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {heldQ.data && <CardFooterLink dark to="/brand/orders">{held.count > 3 ? `See all ${held.label} orders` : 'All orders'}</CardFooterLink>}
        </section>
      </div>

      <section aria-labelledby="posts" className="flex flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
          <h2 id="posts" className="text-h3 font-bold">Your hire posts</h2>
          <Link to="/brand/hire-posts" className="link inline-flex min-h-11 items-center text-sm">All hire posts</Link>
        </div>
        {postsQ.isPending ? (
          <div className="mt-3 flex flex-col gap-2" role="status"><span className="sr-only">Loading hire posts</span>{[0, 1].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : postsQ.isError && !postsQ.data ? <div className="mt-3"><Retry q={postsQ} what="your hire posts" /></div>
          : livePosts.length === 0 ? (
            <p className="py-6 text-muted">No open hire posts. Set a fixed budget, say what videos you need, and let creators apply. <Link to="/brand/hire-posts/new" className="link">Post a hire</Link></p>
          ) : (
            <ul className="stagger flex flex-col divide-y divide-line">
              {livePosts.map((p) => (
                <li key={p._id}>
                  <Link to={`/brand/hire-posts/${p._id}`} className="group -mx-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-xl px-2 py-3 transition hover:bg-surface-2">
                    <span className="min-w-0 flex-[1_1_14rem]">
                      <strong className="block break-words">{p.title}</strong>
                      <span className="block text-sm text-muted">{p.proposalCount || 0} applicant{p.proposalCount === 1 ? '' : 's'} · {p.hiredCount || 0} of {p.slots} hired · {formatBDT(p.price)} each</span>
                    </span>
                    <Badge map={POST_STATUS} status={p.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
      </section>

      <section aria-labelledby="recent" className="flex flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
          <h2 id="recent" className="text-h3 font-bold">Recent orders</h2>
          {recent.length > 0 && <Link to="/brand/orders" className="link inline-flex min-h-11 items-center text-sm">All orders</Link>}
        </div>
        {recentQ.isPending ? (
          <div className="mt-3 flex flex-col gap-2" role="status"><span className="sr-only">Loading orders</span>{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : recentQ.isError && !recentQ.data ? <div className="mt-3"><Retry q={recentQ} what="your orders" /></div>
          : recent.length === 0 ? (
            <p className="py-6 text-muted">No orders yet. When you order a package, it shows up here. <Link to="/creators" className="link">Find a creator</Link></p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {recent.map((o) => (
                <li key={o._id}>
                  <Link to={`/brand/orders/${o._id}`} className="-mx-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-xl px-2 py-3 transition hover:bg-surface-2">
                    <span className="min-w-0 flex-[1_1_14rem]">
                      <strong className="block break-words">{o.creator?.displayName}</strong>
                      <span className="block truncate text-sm text-muted">{o.package.title}</span>
                    </span>
                    <span className="flex items-center gap-4">
                      <span className="font-display font-bold tabular-nums">{formatBDT(o.total)}</span>
                      <StatusBadge status={o.status} side="brand" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
      </section>

      <section aria-labelledby="top" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
          <h2 id="top" className="text-h3 font-bold">Top creators for you</h2>
          <Link to="/creators" className="link inline-flex min-h-11 items-center text-sm">See all creators</Link>
        </div>
        {topQ.isPending ? (
          <div className={CREATOR_GRID} role="status"><span className="sr-only">Loading creators</span>{[0, 1, 2, 3].map((i) => <CreatorCardSkeleton key={i} />)}</div>
        ) : topQ.isError && !topQ.data ? <Retry q={topQ} what="creators" />
          : topQ.data.items.length === 0 ? <p className="text-muted">Creators are joining now. Check back soon.</p>
            : <div className={CREATOR_GRID}>{topQ.data.items.map((c) => <CreatorCard key={c._id} c={c} />)}</div>}
      </section>
    </div>
  );
}
