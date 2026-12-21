import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { formatBDT, formatCount, nicheLabel, PLATFORM_LABELS, PLATFORMS } from '../lib/format';
import { formatDate } from '../lib/orders';
import { Alert, BusyLabel, EmptyState, ErrorState, NotForCreators, PageSkeleton, SignUpToBrowse, PlatformIcon, VerifiedBadge } from '../components/ui';
import { useAuth } from '../auth/AuthProvider';
import { Icon, Stars } from '../components/icons';
import { FlipGroup, useIndicator } from '../components/motion';
import { Avatar, MediaTile, SafeImage } from '../components/Media';
import { SocialStats } from '../components/ConnectedAccounts';

export default function CreatorProfile() {
  const { slug } = useParams();
  const { account, firebaseUser, creatorProfile, loading } = useAuth();
  // A signed-in creator sees only their own public profile; other creators' profiles are for brands.
  const blocked = account?.role === 'creator' && creatorProfile?.slug !== slug;
  // Logged-out visitors are asked to sign up as a brand before opening a profile.
  const loggedOut = !loading && !firebaseUser;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const message = useMutation({
    mutationFn: (creatorId) => api('/conversations', { method: 'POST', body: { creatorId } }),
    onSuccess: ({ conversation }) => {
      // Refresh the list so the new conversation is there when Messages opens.
      qc.invalidateQueries({ queryKey: ['conversations'] });
      navigate(`/brand/messages/${conversation._id}`);
    },
  });
  const { data, isPending, error, refetch } = useQuery({ queryKey: ['creator', slug], queryFn: () => api(`/creators/${slug}`), enabled: !loading && !blocked && !loggedOut });
  const [tab, setTab] = useState('all');

  if (blocked) return <NotForCreators ownSlug={creatorProfile?.slug} />;
  if (loggedOut) return <SignUpToBrowse />;

  if (isPending) return <PageSkeleton shape="profile" page />;
  // A brand on a limited plan opened a creator past its limit.
  if (error?.details?.code === 'plan_limit') {
    return (
      <div className="page max-w-[36rem] py-16">
        <EmptyState icon={<Icon name="lock" className="h-6 w-6" />} title="This creator is outside your plan"
          action={<div className="flex flex-wrap justify-center gap-3"><Link to="/brand/billing" className="btn-primary">See plans</Link><Link to="/brand/hire-posts/new" className="btn-outline">Post a hire</Link></div>}>
          Upgrade to see more creators. If this creator applies to one of your hire posts, you can see their profile on any plan.
        </EmptyState>
      </div>
    );
  }
  if (error?.status === 404 || (error && !data && error.status >= 400 && error.status < 500)) {
    return <div className="page max-w-[36rem] py-16"><EmptyState title="Creator not found" action={<Link to="/creators" className="btn-primary">Browse creators</Link>}>This profile may have moved or isn't public yet.</EmptyState></div>;
  }
  if (error && !data) return <div className="page max-w-[36rem] py-16"><ErrorState title="Could not load this creator" onRetry={refetch} /></div>;

  const { profile: p, portfolio, packages, reviews = [] } = data;
  const canOrder = !p.isPreview && (!firebaseUser || account?.role === 'brand');
  const orderLink = (id) => (firebaseUser ? `/checkout/${id}` : '/login');
  const platformsWithWork = PLATFORMS.filter((pl) => portfolio.some((i) => i.platform === pl));
  const shown = tab === 'all' ? portfolio : portfolio.filter((i) => i.platform === tab);
  // Connected (verified) accounts count once there is one; until then the typed-in numbers do.
  const verifiedSocials = (p.socials || []).filter((s) => s.verified);
  const totalFollowers = (verifiedSocials.length ? verifiedSocials : p.socials || []).reduce((n, s) => n + (Number(s.followers) || 0), 0);
  const fromPrice = packages.length ? Math.min(...packages.map((x) => x.price)) : null;

  return (
    <div className="pb-[clamp(3rem,7vw,5rem)]">
      {p.isPreview && <div className="page pt-4"><Alert kind="info">Preview: this profile is not public yet.</Alert></div>}
      <div className="page pt-4">
        <div className="relative aspect-[5/2] overflow-hidden rounded-3xl bg-[linear-gradient(120deg,var(--brand-tint),var(--tint-instagram))] sm:aspect-[4/1]">
          <SafeImage src={p.coverUrl} transform="c_fill,w_1600,h_400,q_auto,f_auto" loading="eager" className="absolute inset-0 h-full w-full object-cover" />
        </div>
      </div>

      <div className="page grid gap-[clamp(2rem,5vw,3rem)] lg:grid-cols-[minmax(0,1fr)_minmax(19rem,23rem)]">
        <div className="min-w-0">
          {/* Only the photo reaches up over the cover; the name and headline start below it, so they never sit on the cover. */}
          <div className="flex flex-wrap items-start gap-x-5 gap-y-3 px-[clamp(0.5rem,2vw,1.5rem)]">
            <span className="relative -mt-[clamp(2.5rem,6vw,3.5rem)] inline-flex shrink-0">
              <Avatar src={p.avatarUrl} name={p.displayName} loading="eager" transform="c_fill,w_240,h_240,q_auto,f_auto" className="aspect-square w-[clamp(5.5rem,14vw,7.5rem)] border-4 border-canvas bg-tint-instagram text-[clamp(1.5rem,4vw,2.25rem)] shadow-raise" />
              {p.verified && <VerifiedBadge className="absolute right-[6%] bottom-[6%] h-[clamp(1.5rem,3.6vw,2rem)] w-[clamp(1.5rem,3.6vw,2rem)] shadow-card" />}
            </span>
            <div className="min-w-0 flex-[1_1_14rem] pt-3">
              <h1 className="text-h1 font-bold break-words">{p.displayName}</h1>
              {(p.headline || p.city || p.division) && <p className="mt-1 text-muted">{[p.headline, p.city || p.division].filter(Boolean).join(' · ')}</p>}
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-3">
            {[
              ['Followers', totalFollowers ? formatCount(totalFollowers) : 'Not added', totalFollowers ? (verifiedSocials.length ? 'Verified' : 'Self-reported') : null],
              ...(p.engagementRate != null ? [['Engagement', `${p.engagementRate}%`, 'Avg. of latest posts']] : []),
              ['Rating', p.ratingCount > 0 ? `${p.ratingAvg.toFixed(1)} of 5 (${p.ratingCount})` : 'New'],
              ['From', fromPrice != null ? formatBDT(fromPrice) : 'No packages'],
            ].map(([k, v, note]) => (
              <div key={k} className="rounded-2xl border border-line bg-surface px-4 py-3">
                <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{k}</dt>
                <dd className="mt-0.5 font-display text-h3 font-bold tabular-nums">{v}</dd>
                {note && <dd className="text-xs text-muted">{note}</dd>}
              </div>
            ))}
          </dl>

          {(p.niches?.length > 0 || p.languages?.length > 0) && (
            <div className="mt-5 flex flex-wrap gap-2">
              {p.niches?.map((n) => <span key={n} className="chip border border-line bg-surface-2 text-ink-2">{nicheLabel(n)}</span>)}
              {p.languages?.map((l) => <span key={l} className="chip border border-line bg-surface text-muted">{l}</span>)}
            </div>
          )}

          {p.socials?.length > 0 && (
            <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-3">
              {p.socials.map((s) => (
                <li key={s.platform + s.handle} className="card flex min-w-0 items-center gap-3 p-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-ink-2"><PlatformIcon platform={s.platform} className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <span className="flex min-w-0 items-center gap-1">
                      {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="block truncate font-semibold hover:text-accent-fg">@{s.handle.replace(/^@/, '')}<span className="sr-only"> (opens in a new tab)</span></a> : <span className="block truncate font-semibold">@{s.handle.replace(/^@/, '')}</span>}
                      {s.verified && <VerifiedBadge className="h-4 w-4 ring-0" />}
                    </span>
                    {s.verified ? <SocialStats s={s} className="mt-0.5" /> : <span className="text-sm text-muted">{formatCount(s.followers)} followers (self-reported)</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {p.bio && <section className="mt-10"><h2 className="text-h2 font-bold">About</h2><p className="mt-3 max-w-[44rem] leading-relaxed whitespace-pre-line text-ink-2">{p.bio}</p></section>}

          <section className="mt-10" aria-labelledby="work">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="work" className="text-h2 font-bold">Sample work</h2>
              {platformsWithWork.length > 1 && (
                <SampleTabs tabs={['all', ...platformsWithWork]} tab={tab} setTab={setTab} />
              )}
            </div>
            {shown.length ? (
              <FlipGroup flipKey={shown.map((i) => i._id).join()} className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-4">
                {shown.map((item) => (
                  <figure key={item._id} data-flip={item._id} className="card card-hover min-w-0 overflow-hidden">
                    <MediaTile file={{ ...item, name: item.caption || `${PLATFORM_LABELS[item.platform]} sample` }} ratio="9/16" flush thumb="c_fill,w_400,h_711,q_auto,f_auto" />
                    <figcaption className="flex min-w-0 items-center gap-1.5 px-3 py-2.5 text-sm">
                      <PlatformIcon platform={item.platform} decorative className="h-4 w-4 text-muted" />
                      <span className="sr-only">{PLATFORM_LABELS[item.platform]}: </span>
                      <span className="truncate text-ink-2">{item.caption || PLATFORM_LABELS[item.platform]}</span>
                    </figcaption>
                  </figure>
                ))}
              </FlipGroup>
            ) : <p className="mt-3 text-muted">No samples yet.</p>}
          </section>

          <section className="mt-10" aria-labelledby="reviews">
            <h2 id="reviews" className="text-h2 font-bold">Reviews {p.ratingCount > 0 && <span className="font-sans text-base font-normal text-muted">· {p.ratingAvg.toFixed(1)} of 5 ({p.ratingCount})</span>}</h2>
            {reviews.length === 0 ? <p className="mt-3 text-muted">No reviews yet.</p> : (
              <ul className="mt-4 flex flex-col gap-3">
                {reviews.map((r) => (
                  <li key={r._id} className="card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Stars value={r.rating} />
                      <span className="text-sm text-muted">{r.brandName || 'Brand'} · {formatDate(r.createdAt)}</span>
                    </div>
                    {r.comment && <p className="mt-2 leading-relaxed text-ink-2">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Sticky only while the packages fit on a laptop screen; a taller sticky column would hide its last package. */}
        <aside className={`min-w-0 lg:self-start lg:pt-6 ${packages.length <= 2 ? 'lg:sticky lg:top-24' : ''}`} aria-labelledby="pk">
          <h2 id="pk" className="text-h2 font-bold">Packages</h2>
          <div className="mt-4 flex flex-col gap-4">
            {packages.length ? packages.map((pk) => (
              <div key={pk._id} className="card flex flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-muted"><PlatformIcon platform={pk.platform} decorative />{PLATFORM_LABELS[pk.platform]}</span>
                    <h3 className="mt-1 text-h3 font-bold">{pk.title}</h3>
                  </div>
                  <span className="shrink-0 font-display text-h3 font-bold tabular-nums">{formatBDT(pk.price)}</span>
                </div>
                {pk.description && <p className="text-sm text-ink-2">{pk.description}</p>}
                <ul className="flex flex-col gap-1.5 text-sm text-ink-2">
                  {pk.deliverables.map((d) => (
                    <li key={d} className="flex items-start gap-2"><Icon name="check" className="mt-0.5 h-4 w-4 text-success-fg" />{d}</li>
                  ))}
                </ul>
                <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-sm text-muted">
                  <span>Delivery in {pk.deliveryDays} day{pk.deliveryDays > 1 ? 's' : ''}</span>
                  <span>{pk.revisions} revision{pk.revisions === 1 ? '' : 's'}</span>
                </p>
                {canOrder && <Link to={orderLink(pk._id)} state={{ from: `/checkout/${pk._id}` }} className="btn-primary w-full">Order this package</Link>}
              </div>
            )) : <p className="text-muted">No packages yet.</p>}
          </div>
          <p className="mt-4 flex items-start gap-2 text-sm text-muted">
            <Icon name="lock" className="mt-0.5 h-4 w-4 text-success-fg" />
            Your payment is held safely until you approve the content.
          </p>
          {account?.role === 'brand' && !p.isPreview && (
            <button type="button" className="btn-outline mt-4 w-full" disabled={message.isPending} onClick={() => message.mutate(p._id)}>
              <BusyLabel busy={message.isPending} busyText="Opening chat…">Message {p.displayName.split(' ')[0]}</BusyLabel>
            </button>
          )}
          {message.isError && <div className="mt-3"><Alert>Could not start a conversation: {message.error.message}</Alert></div>}
          {!firebaseUser && <p className="mt-4 text-sm text-ink-2"><Link to="/signup" className="link">Sign up as a brand</Link> to order or send a message.</p>}
        </aside>
      </div>
    </div>
  );
}

/** Platform filter for sample work; the filled pill slides between choices. */
function SampleTabs({ tabs, tab, setTab }) {
  const [ref, indicator] = useIndicator('[aria-pressed="true"]', [tab, tabs.length]);
  return (
    <div ref={ref} role="group" aria-label="Filter samples by platform" className="relative flex flex-wrap gap-2">
      {indicator('rounded-full bg-brand shadow-card')}
      {tabs.map((t) => (
        <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className="pill relative z-10 aria-pressed:border-transparent aria-pressed:bg-transparent aria-pressed:text-on-brand">
          {t !== 'all' && <PlatformIcon platform={t} decorative />}{t === 'all' ? 'All' : PLATFORM_LABELS[t]}
        </button>
      ))}
    </div>
  );
}
