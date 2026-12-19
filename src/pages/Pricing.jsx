import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { formatBDT } from '../lib/format';
import { useAuth } from '../auth/AuthProvider';
import { PageSpinner } from '../components/ui';

const Tick = () => <svg className="mt-0.5 h-[18px] w-[18px] shrink-0 text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>;
export const limitText = (n, one, many) => (n === -1 ? `Unlimited ${many}` : `${n} ${n === 1 ? one : many}`);

export default function Pricing() {
  const { account } = useAuth();
  const [who, setWho] = useState(account?.role === 'creator' ? 'creators' : 'brands');
  const { data, isPending } = useQuery({ queryKey: ['plans'], queryFn: () => api('/plans') });
  if (isPending) return <PageSpinner />;
  const ctaFor = (role) => (account?.role === role ? `/${role}/billing` : account ? '/account' : `/signup?role=${role === 'brand' ? 'brand' : 'creator'}`);

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-12">
      <h1 className="text-center text-4xl font-bold md:text-[44px]">Simple monthly plans</h1>
      <p className="mx-auto mt-3 max-w-[620px] text-center text-[17px] leading-relaxed text-muted">
        {who === 'brands' ? 'Every brand starts free with 10 creators to see. Plans show you more creators and let you run more hire posts.' : 'One plan keeps your profile listed and lets you apply to every hire post.'}
      </p>
      <div role="tablist" aria-label="Plans for" className="mx-auto mt-7 flex w-fit gap-1 rounded-full bg-[#F1F1F5] p-1">
        {[['brands', 'Brands'], ['creators', 'Creators']].map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={who === k} onClick={() => setWho(k)}
            className={`min-h-11 rounded-full px-6 font-semibold ${who === k ? 'bg-white shadow-sm' : ''}`}>{label}</button>
        ))}
      </div>

      {who === 'brands' ? (
        <div className="mt-9 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
          {data.brandPlans.map((p, i) => {
            const popular = i === 2;
            return (
              <section key={p.key} className={`flex flex-col gap-4 rounded-[18px] p-6 ${popular ? 'border-2 border-brand bg-[#F7F5FF]' : 'border border-line'}`}>
                <div className="flex items-center justify-between"><h2 className="text-xl font-bold">{p.name}</h2>{popular && <span className="chip bg-sun text-ink">Most popular</span>}</div>
                <div><span className="font-display text-4xl font-bold">{formatBDT(p.price)}</span><span className="text-muted"> / month</span></div>
                <ul className="flex flex-col gap-2.5 text-[15px]">
                  <li className="flex gap-2.5"><Tick />{p.visibleCreators === -1 ? 'See every creator' : `See ${p.visibleCreators} creators`}</li>
                  <li className="flex gap-2.5"><Tick />{limitText(p.openPosts, 'open hire post', 'open hire posts')}</li>
                  <li className="flex gap-2.5"><Tick />Creators who apply to your posts are always visible</li>
                </ul>
                <Link to={ctaFor('brand')} className={`mt-auto ${popular ? 'btn-dark' : 'btn-outline'}`}>{p.price === 0 ? 'Start free' : `Choose ${p.name}`}</Link>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="mx-auto mt-9 flex max-w-[520px] flex-col gap-4 rounded-[20px] border-2 border-brand p-8">
          <div className="flex items-center justify-between"><h2 className="text-2xl font-bold">Creator plan</h2>{data.creatorPlan.trialDays > 0 && <span className="chip bg-sun text-ink">First {data.creatorPlan.trialDays} days free</span>}</div>
          <div><span className="font-display text-[44px] font-bold">{formatBDT(data.creatorPlan.price)}</span><span className="text-muted"> / month</span></div>
          <ul className="flex flex-col gap-2.5 text-[15px]">
            <li className="flex gap-2.5"><Tick />Listed in Browse so brands can find you</li>
            <li className="flex gap-2.5"><Tick />Sell your own packages</li>
            <li className="flex gap-2.5"><Tick />Apply to every hire post, budgets already deposited</li>
            <li className="flex gap-2.5"><Tick />Paid to bKash, Nagad or bank after approval</li>
          </ul>
          <Link to={ctaFor('creator')} className="btn-primary min-h-12">{data.creatorPlan.trialDays > 0 ? 'Start free trial' : 'Join as a creator'}</Link>
          <p className="text-center text-[13px] text-muted">{data.fees.creatorFeePct}% commission on each completed order. Renew each month, no automatic charges.</p>
        </section>
      )}
    </div>
  );
}
