import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { NICHES, PLATFORMS, PLATFORM_LABELS, nicheLabel } from '../lib/format';
import CreatorCard from '../components/CreatorCard';

const check = <path d="M8.5 12l2.5 2.5 4.5-5" />;

export default function Home() {
  const navigate = useNavigate();
  const [platform, setPlatform] = useState('');
  const [niche, setNiche] = useState('');
  const featured = useQuery({
    queryKey: ['creators', 'featured'],
    queryFn: () => api('/creators', { query: { sort: 'rating', limit: 8 } }),
  });

  function search(e) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (platform) q.set('platform', platform);
    if (niche) q.set('niche', niche);
    navigate(`/creators?${q}`);
  }

  return (
    <>
      <section className="bg-brand-soft">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-12 px-6 pb-16 pt-14 md:pt-[72px]">
          <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-dark">Bangladesh's creator marketplace</p>
            <h1 className="text-4xl font-bold leading-[1.05] md:text-[56px]">Hire creators for TikTok, Instagram, YouTube and Facebook</h1>
            <p className="max-w-[560px] text-lg leading-relaxed text-[#4A4C57]">See real sample videos and fixed prices in taka. Pay safely: your money is held until you approve the content.</p>
            <form role="search" onSubmit={search} className="flex max-w-[620px] flex-wrap gap-2 rounded-2xl border border-[#DAD6F5] bg-white p-2">
              <label className="flex flex-[1_1_160px] flex-col px-2.5 py-1.5 text-xs font-semibold text-[#4A4C57]">Platform
                <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="bg-transparent py-1 text-[15px] font-medium text-ink outline-none">
                  <option value="">Any platform</option>
                  {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)}
                </select>
              </label>
              <label className="flex flex-[1_1_160px] flex-col border-[#ECEAF7] px-2.5 py-1.5 text-xs font-semibold text-[#4A4C57] sm:border-l">Category
                <select value={niche} onChange={(e) => setNiche(e.target.value)} className="bg-transparent py-1 text-[15px] font-medium text-ink outline-none">
                  <option value="">Any category</option>
                  {NICHES.map((n) => <option key={n} value={n}>{nicheLabel(n)}</option>)}
                </select>
              </label>
              <button type="submit" className="btn-primary min-h-[52px] flex-[1_1_120px] px-7">Search</button>
            </form>
            <ul className="flex flex-wrap gap-5 text-sm text-ink-2">
              {['Payment held until you approve', 'Creators checked by our team', 'bKash, Nagad or card'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="#1F8A5B" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" />{check}</svg>{t}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid min-w-0 flex-[1_1_320px] grid-cols-2 gap-4" aria-hidden="true">
            <div className="aspect-[9/16] rounded-2xl bg-[#E4DEFF]" />
            <div className="mt-10 aspect-[9/16] rounded-2xl bg-[#FFE3D6]" />
          </div>
        </div>
      </section>

      <section aria-labelledby="featured" className="mx-auto max-w-[1200px] px-6 py-16">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <h2 id="featured" className="text-3xl font-bold">Featured creators</h2>
          <Link to="/creators" className="font-semibold text-brand">See all creators →</Link>
        </div>
        {featured.data?.items?.length ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
            {featured.data.items.map((c) => <CreatorCard key={c._id} c={c} />)}
          </div>
        ) : (
          <p className="text-muted">{featured.isPending ? 'Loading creators…' : 'Creators are joining now. Check back soon.'}</p>
        )}
      </section>

      <section id="how" aria-labelledby="how-h" className="border-y border-[#EFEFF4] bg-soft">
        <div className="mx-auto max-w-[1200px] px-6 py-16">
          <h2 id="how-h" className="mb-8 text-3xl font-bold">How hiring works</h2>
          <ol className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-6">
            {[
              ['Find a creator', 'Filter by platform, category, price and location. Watch their sample videos.'],
              ['Order a package', 'Write a short brief and pay. We hold the money safely while the creator works.'],
              ['Approve and release', 'Review the content, ask for a revision if needed, then approve to pay the creator.'],
            ].map(([t, d], i) => (
              <li key={t} className="flex flex-col gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint font-bold text-brand-dark">{i + 1}</span>
                <strong className="text-lg">{t}</strong>
                <span className="leading-relaxed text-[#4A4C57]">{d}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-6 py-16">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-ink p-8 text-white md:p-12">
          <div className="flex flex-[1_1_420px] flex-col gap-3">
            <h2 className="text-3xl font-bold">Are you a creator?</h2>
            <p className="text-[17px] leading-relaxed text-[#C9CAD3]">Show your best videos, set your own prices, and get paid to bKash, Nagad or your bank once the brand approves.</p>
          </div>
          <Link to="/signup?role=creator" className="btn bg-sun px-6 py-4 font-bold text-ink hover:bg-[#FFC56E]">Join as a creator</Link>
        </div>
      </section>
    </>
  );
}
