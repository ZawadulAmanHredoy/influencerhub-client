import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../auth/AuthProvider';
import { NICHES, PLATFORMS, PLATFORM_LABELS, nicheLabel } from '../lib/format';
import CreatorCard, { CREATOR_GRID, CreatorCardSkeleton } from '../components/CreatorCard';
import { ErrorState, PlatformIcon, SignUpToBrowse } from '../components/ui';
import { Icon, PayLogos } from '../components/icons';
import { Magnetic, useSpotlight } from '../components/motion';
import Slideshow from '../components/Slideshow';
import { BRAND_PHOTOS, CREATOR_PHOTOS, HERO_PHOTOS } from '../lib/photos';

const TRUST = ['Payment held until you approve', 'Creators checked by our team', 'Fixed prices in taka'];

const STEPS = [
  ['Find a creator', 'Filter by platform, category, price and location. Watch their sample videos.', 'search'],
  ['Order a package', 'Write a short brief and pay. We hold the money safely while the creator works.', 'lock'],
  ['Approve and release', 'Review the content, ask for a revision if needed, then approve to pay the creator.', 'checkCircle'],
];

/**
 * Hero art: creators at work (Unsplash photos, see CREDITS.md) in a slideshow, each shown whole in its own
 * landscape shape, with the platforms and the two promises as floating chips placed clear of the creators' faces.
 */
function HeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-[34rem] px-[4%] pt-[6%] pb-[9%] lg:mx-0 lg:ml-auto">
      <div className="relative aspect-[3/2] overflow-hidden rounded-[clamp(1.25rem,3vw,2rem)] skeleton border border-white/15 shadow-pop">
        <Slideshow set={HERO_PHOTOS} sizes="(min-width: 1024px) 34rem, 92vw" eager label="Hero photos" dotsClassName="absolute right-2 bottom-2.5" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-scrim/45 via-transparent to-transparent" />
      </div>
      {/* The four platforms, centred down the photo's height. */}
      <ul aria-hidden="true" className="absolute top-[6%] bottom-[9%] left-0 flex flex-col justify-center gap-1.5 sm:gap-2">
        {['tiktok', 'instagram', 'youtube', 'facebook'].map((p, i) => (
          <li key={p} style={{ animationDelay: `${-i * 1.5}s` }} className="flex h-9 w-9 animate-float items-center justify-center rounded-full bg-white text-ink shadow-pop sm:h-10 sm:w-10"><PlatformIcon platform={p} decorative className="h-4 w-4 sm:h-4.5 sm:w-4.5" /></li>
        ))}
      </ul>
      <div aria-hidden="true" style={{ animationDelay: '-4s' }} className="absolute top-0 right-[6%] animate-float rounded-2xl bg-sun px-3.5 py-2.5 font-display text-sm font-bold text-on-sun shadow-pop">Fixed prices in ৳</div>
      <div aria-hidden="true" style={{ animationDelay: '-2s' }} className="on-light absolute bottom-0 left-0 flex animate-float items-center gap-2.5 rounded-2xl border border-line bg-surface px-3.5 py-3 text-ink shadow-pop sm:left-[10%]">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-on-brand">
          <Icon name="lock" className="h-5 w-5" />
        </span>
        <span className="text-sm leading-tight"><span className="block font-semibold">Payment held</span><span className="text-xs text-muted">until you approve</span></span>
      </div>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const spot = useSpotlight();
  const spotCta = useSpotlight();
  const [platform, setPlatform] = useState('');
  const [niche, setNiche] = useState('');
  const { account, creatorProfile, firebaseUser, loading } = useAuth();
  // A signed-in creator doesn't see other creators: no search, no featured list, and no request for it.
  const isCreator = account?.role === 'creator';
  // Logged-out visitors get the top 5 from the public featured list; brands and admins get the top 8 from the
  // full list. If the public list isn't there (or fails), visitors see the sign-up prompt, with no retries.
  const loggedOut = !firebaseUser;
  const featured = useQuery({
    queryKey: ['creators', 'featured', loggedOut ? 'public' : 'signed-in'],
    queryFn: () => (loggedOut ? api('/creators/featured', { query: { limit: 5 } }) : api('/creators', { query: { sort: 'rating', limit: 8 } })),
    enabled: !loading && !isCreator,
    ...(loggedOut ? { retry: false } : {}),
  });

  function search(e) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (platform) q.set('platform', platform);
    if (niche) q.set('niche', niche);
    navigate(`/creators?${q}`);
  }

  const selectWrap = 'flex min-w-0 flex-[1_1_10rem] flex-col rounded-xl px-3 py-2 text-xs font-semibold text-muted transition focus-within:bg-surface-2 focus-within:ring-2 focus-within:ring-accent/40 hover:bg-surface-2';
  const selectCls = 'min-h-7 w-full cursor-pointer bg-transparent pt-0.5 text-[0.9375rem] font-medium text-ink focus:outline-none';

  return (
    <>
      <section onPointerMove={spot} className="on-dark spotlight-light relative overflow-hidden bg-sidebar text-white">
        {/* Two faint rings behind the hero, drawn in white on the purple. */}
        <span aria-hidden="true" className="pointer-events-none absolute -top-40 -right-40 -z-10 h-[34rem] w-[34rem] rounded-full border border-white/10" />
        <span aria-hidden="true" className="pointer-events-none absolute -top-20 -right-20 -z-10 h-[22rem] w-[22rem] rounded-full border border-white/10" />
        <div className="page grid items-center gap-[clamp(2.5rem,6vw,4rem)] pt-[calc(var(--site-header-h,4.25rem)+clamp(2rem,6vw,4.5rem))] pb-[clamp(3rem,8vw,5.5rem)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="flex min-w-0 animate-rise flex-col gap-6">
            <h1 className="text-display font-bold">Hire creators for TikTok, Instagram, YouTube and Facebook</h1>
            <p className="max-w-[36rem] text-lead text-sidebar-text">See real sample videos and fixed prices in taka. Pay safely: your money is held until you approve the content.</p>
            {isCreator ? (
              <div className="flex flex-wrap gap-3">
                <Link to="/creator" className="btn-sun min-h-[3.25rem] px-7">Go to your dashboard<Icon name="arrowRight" className="h-5 w-5" /></Link>
                {creatorProfile?.slug && <Link to={`/c/${creatorProfile.slug}`} className="btn min-h-[3.25rem] border border-white/40 px-7 text-white hover:bg-white/10">View your public profile</Link>}
              </div>
            ) : (
            <form role="search" aria-label="Find creators" onSubmit={search} className="on-light flex w-full max-w-[40rem] flex-wrap items-stretch gap-1 rounded-2xl bg-surface p-1.5 text-ink shadow-pop">
              <label className={selectWrap}>Platform
                <select value={platform} onChange={(e) => setPlatform(e.target.value)} className={selectCls}>
                  <option value="">Any platform</option>
                  {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)}
                </select>
              </label>
              <span aria-hidden="true" className="my-2 hidden w-px bg-line sm:block" />
              <label className={selectWrap}>Category
                <select value={niche} onChange={(e) => setNiche(e.target.value)} className={selectCls}>
                  <option value="">Any category</option>
                  {NICHES.map((n) => <option key={n} value={n}>{nicheLabel(n)}</option>)}
                </select>
              </label>
              <Magnetic className="flex-[1_1_8rem]">
                <button type="submit" className="group btn-primary min-h-[3.25rem] w-full px-7">
                  <Icon name="search" className="h-5 w-5 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-12" />
                  Search
                </button>
              </Magnetic>
            </form>
            )}
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-sidebar-text">
              {TRUST.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Icon name="checkCircle" className="h-[1.125rem] w-[1.125rem] text-white" />{t}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-3 text-sm text-sidebar-muted"><span>Pay with</span><PayLogos className="h-8" label="Ways to pay" /></div>
          </div>
          <HeroArt />
        </div>
      </section>

      {isCreator ? (
        <section aria-labelledby="your-work" className="page section-y">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-surface p-[clamp(1.5rem,4vw,2.5rem)] shadow-card">
            <div className="min-w-0 flex-[1_1_20rem]">
              <h2 id="your-work" className="text-h2 font-bold">Your orders and earnings are on your dashboard</h2>
              <p className="mt-2 text-muted">Keep your samples and packages up to date so brands can hire you.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/creator" className="btn-primary">Go to your dashboard</Link>
              <Link to="/creator/packages" className="btn-outline">Your packages</Link>
            </div>
          </div>
        </section>
      ) : (
      <section aria-labelledby="featured" className="page section-y">
        <div className="mb-[clamp(1.5rem,3vw,2rem)] flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="featured" className="text-h1 font-bold">Featured creators</h2>
          </div>
          <Link to="/creators" className="group btn-outline">See all creators<Icon name="arrowRight" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" /></Link>
        </div>
        {featured.data?.items?.length ? (
          <div className={CREATOR_GRID}>{featured.data.items.map((c) => <CreatorCard key={c._id} c={c} />)}</div>
        ) : featured.isPending ? (
          <div className={CREATOR_GRID} role="status"><span className="sr-only">Loading creators</span>{Array.from({ length: 4 }, (_, i) => <CreatorCardSkeleton key={i} />)}</div>
        ) : featured.isError && !featured.data && loggedOut ? (
          <SignUpToBrowse compact />
        ) : featured.isError && !featured.data ? (
          <ErrorState title={featured.error?.status === 403 ? 'This account can’t see the creator list' : 'Could not load creators'} onRetry={featured.refetch}>
            {featured.error?.status === 403 ? 'Try logging out and back in. If it keeps happening, contact our team.' : null}
          </ErrorState>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-line-strong/50 bg-surface px-6 py-8">
            <p className="text-muted">Creators are joining now. Check back soon.</p>
            <Link to="/signup?role=creator" className="btn-outline">Join as a creator</Link>
          </div>
        )}
      </section>
      )}

      <section id="how" aria-labelledby="how-h" className="scroll-mt-20 border-y border-line bg-surface">
        <div className="page section-y">
          <h2 id="how-h" className="mb-[clamp(1.75rem,4vw,2.5rem)] text-h1 font-bold">How hiring works</h2>
          {/* The section is written for brands, so it opens on them: business owners and teams at work (Unsplash photos, see CREDITS.md). */}
          <div className="relative mb-[clamp(1.25rem,3vw,2rem)] skeleton aspect-[16/9] overflow-hidden rounded-3xl border border-line shadow-card sm:aspect-[21/9]">
            <Slideshow set={BRAND_PHOTOS} sizes="(min-width: 1200px) 72rem, 94vw" label="Photos of brands at work" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-r from-sidebar/55 via-sidebar/10 to-transparent" />
          </div>
          {/* Step cards keep one size; the one under the pointer lifts a little and fills purple. Nothing reflows. */}
          <ol className="flex flex-col gap-[clamp(1rem,2.5vw,1.5rem)] lg:flex-row">
            {STEPS.map(([t, d, icon], i) => (
              <li key={t} className="step-card group relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-2xl border border-line bg-canvas p-6 hover:-translate-y-1 hover:border-brand hover:bg-brand hover:text-on-brand hover:shadow-pop motion-reduce:hover:translate-y-0 lg:flex-1">
                <span aria-hidden="true" className="pointer-events-none absolute -right-2 -bottom-7 font-display text-[7.5rem] leading-none font-extrabold text-brand/20 group-hover:-translate-y-2 group-hover:text-white/25">{i + 1}</span>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-on-brand group-hover:bg-white group-hover:text-ink">
                  <Icon name={icon} className="h-5 w-5" /><span className="sr-only">Step {i + 1}</span>
                </span>
                <strong className="relative pr-12 font-display text-h3">{t}</strong>
                <span className="relative pr-14 leading-relaxed text-ink-2 group-hover:text-white/85">{d}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="page section-y">
        <div onPointerMove={spotCta} className="on-dark spotlight-light relative isolate flex flex-wrap items-center gap-[clamp(1.5rem,4vw,3rem)] overflow-hidden rounded-3xl bg-sidebar p-[clamp(1.75rem,5vw,3.5rem)] text-white">
          {/* Creators talking to their camera at home (Unsplash photos, see CREDITS.md), tinted toward the purple. */}
          <div className="relative aspect-[4/3] w-full max-w-[22rem] skeleton flex-[1_1_16rem] overflow-hidden rounded-2xl border border-white/15 shadow-pop">
            <Slideshow set={CREATOR_PHOTOS} sizes="(min-width: 640px) 22rem, 90vw" label="Photos of creators" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-sidebar/20 mix-blend-multiply" />
          </div>
          <div className="flex min-w-0 flex-[1_1_24rem] flex-col items-start gap-3">
            <h2 className="text-h1 font-bold">Are you a creator?</h2>
            <p className="max-w-[34rem] text-lead text-sidebar-text">Show your best videos, set your own prices, and get paid to bKash, Nagad or your bank once the brand approves.</p>
            <Magnetic className="mt-3">
              <Link to="/signup?role=creator" className="group btn-sun min-h-[3.25rem] px-7">Join as a creator<Icon name="arrowRight" className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" /></Link>
            </Magnetic>
          </div>
        </div>
      </section>
    </>
  );
}
