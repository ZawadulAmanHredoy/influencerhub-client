import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { formatBDT, limitText } from '../lib/format';
import { useAuth } from '../auth/AuthProvider';
import { ErrorState, Skeleton } from '../components/ui';
import { Icon, PayLogos } from '../components/icons';
import { useIndicator } from '../components/motion';

function Feature({ children }) {
  return <li className="flex gap-2.5"><Icon name="checkCircle" className="mt-0.5 h-5 w-5 shrink-0 text-brand-fg" />{children}</li>;
}

/** Placeholder plan cards while prices load. */
function PlansSkeleton({ count }) {
  return (
    <div role="status" className="mt-[clamp(2rem,5vw,3rem)] grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-[clamp(1rem,2vw,1.25rem)]">
      <span className="sr-only">Loading plans</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card flex flex-col gap-4 p-6">
          <Skeleton className="h-6 w-24" /><Skeleton className="h-10 w-36" />
          <div className="flex flex-col gap-2.5"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-4/6" /></div>
          <Skeleton className="mt-2 h-11 w-full" />
        </div>
      ))}
    </div>
  );
}

/**
 * Monthly plans, from GET /api/plans (no sign-in needed). Brands get a few plans that show more creators and
 * allow more open hire posts; creators get one plan that keeps their profile listed. Buttons lead to sign-up,
 * or to the billing page for someone already signed in with that role.
 */
export default function Pricing() {
  const { account } = useAuth();
  const [who, setWho] = useState(account?.role === 'creator' ? 'creators' : 'brands');
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['plans'], queryFn: () => api('/plans') });
  const [tabsRef, indicator] = useIndicator('[aria-selected="true"]', [who]);
  const ctaFor = (role) => (account?.role === role ? `/${role}/billing` : account ? '/account' : `/signup?role=${role}`);
  const brandPlans = data?.brandPlans || [];
  // The third plan is the one most brands pick; with fewer plans, the last paid one.
  const popularKey = (brandPlans[2] || brandPlans.filter((p) => p.price > 0).at(-1))?.key;

  return (
    <div className="page section-y">
      <header className="mx-auto flex max-w-[40rem] animate-rise flex-col items-center gap-3 text-center">
        <p className="chip bg-brand-tint text-brand-fg"><Icon name="tag" className="h-4 w-4" />Pricing</p>
        <h1 className="font-display text-display font-extrabold">Simple monthly plans</h1>
        <p className="text-lead text-muted">
          {who === 'brands'
            ? 'Every brand starts free with a set number of creators to see. Plans show you more creators and let you run more hire posts.'
            : 'One plan keeps your profile listed and lets you apply to every hire post.'}
        </p>
      </header>

      <div ref={tabsRef} role="tablist" aria-label="Plans for" className="relative mx-auto mt-7 flex w-fit gap-1 rounded-full bg-surface-2 p-1">
        {indicator('rounded-full bg-brand shadow-card')}
        {[['brands', 'Brands', 'building'], ['creators', 'Creators', 'user']].map(([k, label, icon]) => (
          <button key={k} type="button" role="tab" aria-selected={who === k} onClick={() => setWho(k)}
            className={`relative z-10 inline-flex min-h-11 items-center gap-2 rounded-full px-[clamp(1rem,4vw,1.75rem)] font-semibold transition-colors duration-300 ${who === k ? 'text-on-brand' : 'text-ink-2 hover:text-ink'}`}>
            <Icon name={icon} className="h-5 w-5" />{label}
          </button>
        ))}
      </div>

      {isPending ? <PlansSkeleton count={who === 'brands' ? 4 : 1} />
        : isError || !data ? <div className="mx-auto mt-10 max-w-[36rem]"><ErrorState title="Could not load plans" onRetry={refetch} /></div>
          : who === 'brands' ? (
            brandPlans.length === 0 ? <p className="mt-10 text-center text-muted">Plans are being set up. Check back soon.</p> : (
              <div key="brands" className="stagger mt-[clamp(2rem,5vw,3rem)] grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-[clamp(1rem,2vw,1.25rem)]">
                {brandPlans.map((p) => {
                  const popular = p.key === popularKey;
                  return (
                    <section key={p.key} aria-labelledby={`plan-${p.key}`}
                      className={`flex flex-col gap-5 rounded-2xl p-6 transition duration-300 ease-out-expo motion-safe:hover:-translate-y-1 ${popular ? 'on-dark bg-sidebar text-white shadow-raise' : 'card card-hover'}`}>
                      <div className="flex items-center justify-between gap-3">
                        <h2 id={`plan-${p.key}`} className="text-h3 font-bold">{p.name}</h2>
                        {popular && <span className="chip bg-white text-ink">Most popular</span>}
                      </div>
                      <p><span className="font-display text-[clamp(2rem,1.7rem+1.2vw,2.5rem)] font-extrabold tracking-[-0.03em] tabular-nums">{formatBDT(p.price)}</span><span className={popular ? 'text-sidebar-text' : 'text-muted'}> / month</span></p>
                      <ul className={`flex flex-col gap-2.5 text-[0.9375rem] ${popular ? 'text-sidebar-text' : 'text-ink-2'}`}>
                        <Feature>{p.visibleCreators === -1 ? 'See every creator' : `See the top ${p.visibleCreators} creators`}</Feature>
                        <Feature>{limitText(p.openPosts, 'open hire post', 'open hire posts')}</Feature>
                        <Feature>Creators who apply to your posts are always visible</Feature>
                      </ul>
                      <Link to={ctaFor('brand')} className={`mt-auto ${popular ? 'btn-primary' : p.price === 0 ? 'btn-outline' : 'btn-dark'}`}>{p.price === 0 ? 'Start free' : `Choose ${p.name}`}</Link>
                    </section>
                  );
                })}
              </div>
            )
          ) : (
            <section key="creators" aria-labelledby="creator-plan" className="on-dark mx-auto mt-[clamp(2rem,5vw,3rem)] flex max-w-[34rem] animate-rise flex-col gap-5 rounded-2xl bg-sidebar p-[clamp(1.5rem,5vw,2.5rem)] text-white shadow-raise">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="creator-plan" className="text-h2 font-bold">Creator plan</h2>
                {data.creatorPlan.trialDays > 0 && <span className="chip bg-white text-ink">First {data.creatorPlan.trialDays} days free</span>}
              </div>
              <p><span className="font-display text-[clamp(2.5rem,2rem+2vw,3.25rem)] font-extrabold tracking-[-0.03em] tabular-nums">{formatBDT(data.creatorPlan.price)}</span><span className="text-sidebar-text"> / month</span></p>
              <ul className="flex flex-col gap-2.5 text-[0.9375rem] text-sidebar-text">
                <Feature>Listed in Browse so brands can find you</Feature>
                <Feature>Sell your own packages</Feature>
                <Feature>Apply to every hire post, budgets already deposited</Feature>
                <Feature>Paid to bKash, Nagad or bank after approval</Feature>
              </ul>
              <Link to={ctaFor('creator')} className="btn-primary min-h-12">{data.creatorPlan.trialDays > 0 ? 'Start free trial' : 'Join as a creator'}</Link>
              <p className="text-center text-sm text-sidebar-muted">{data.fees.creatorFeePct}% commission on each completed order. Renew each month, no automatic charges.</p>
            </section>
          )}

      <div className="mt-[clamp(2.5rem,6vw,4rem)] flex flex-col items-center gap-3 text-center">
        <p className="max-w-[36rem] text-sm text-muted">Plans are paid one month at a time and never renew by themselves. Order payments are held by InfluencerHub until the brand approves the work.</p>
        <PayLogos className="h-7" />
      </div>
    </div>
  );
}
