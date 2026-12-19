import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { cld, formatBDT, INDUSTRY_LABELS, platformList, VIDEO_LENGTH_LABELS } from '../lib/format';
import { formatDate } from '../lib/orders';
import { Stars } from '../lib/hire';
import { useAuth } from '../auth/AuthProvider';
import { EmptyState, PageSpinner } from '../components/ui';

/** A brand's profile as creators see it, laid out like a client profile on Upwork. No contact details. */
export default function BrandPublic() {
  const { id } = useParams();
  const { account } = useAuth();
  const [tab, setTab] = useState('completed');
  const { data, isPending, isError } = useQuery({ queryKey: ['brand-public', id], queryFn: () => api(`/brands/${id}`) });
  if (isPending) return <PageSpinner />;
  if (isError) return <div className="mx-auto max-w-xl px-6 py-16"><EmptyState title="Brand not found" /></div>;

  const { brand: b, stats: s, openPosts, history } = data;
  const workLink = (postId) => (account?.role === 'creator' ? `/creator/work/${postId}` : null);
  const list = tab === 'completed' ? history.completed : history.inProgress;
  const localTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' });

  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-5 px-6 py-8">
      <section className="card flex flex-wrap items-center gap-6 p-6 md:p-8">
        <span className="h-[88px] w-[88px] shrink-0 overflow-hidden rounded-full bg-soft">{b.logoUrl && <img src={cld(b.logoUrl, 'c_fill,w_176,h_176')} alt="" className="h-full w-full object-cover" />}</span>
        <div className="flex min-w-0 flex-[999_1_320px] flex-col gap-1.5">
          <h1 className="flex flex-wrap items-center gap-2 text-3xl font-bold">
            {b.companyName || 'Brand'}
            {b.verified && <svg className="h-6 w-6 text-brand" viewBox="0 0 24 24" fill="currentColor" role="img" aria-label="Verified brand"><path d="M12 2l2.4 2.2 3.2-.4.9 3.1 2.9 1.5-1 3.1 1 3.1-2.9 1.5-.9 3.1-3.2-.4L12 22l-2.4-2.2-3.2.4-.9-3.1-2.9-1.5 1-3.1-1-3.1 2.9-1.5.9-3.1 3.2.4z" /><path d="M8.5 12.2l2.4 2.4 4.6-4.8" stroke="#fff" strokeWidth="2" fill="none" /></svg>}
          </h1>
          <p className="text-sm text-muted">{[b.city, 'Bangladesh'].filter(Boolean).join(', ')} · {localTime} local time</p>
          <p className="text-sm">{b.ratingCount ? <><Stars rating={Math.round(b.ratingAvg)} /> <strong>{b.ratingAvg}</strong> <span className="text-muted">from {b.ratingCount} creator review{b.ratingCount > 1 ? 's' : ''}</span></> : <span className="text-muted">No reviews yet</span>}</p>
        </div>
        {openPosts.length > 0 && <a href="#open-posts" className="btn-primary rounded-full">See open hire posts</a>}
      </section>

      <div className="flex flex-wrap items-start gap-5">
        <aside className="card flex min-w-0 flex-[1_1_280px] flex-col divide-y divide-line">
          <div className="grid grid-cols-3 gap-2 p-6 text-center">
            <Stat v={formatBDT(s.totalPaid)} k="Paid to creators" />
            <Stat v={s.hires} k="Hires" />
            <Stat v={s.hireRate == null ? '—' : `${s.hireRate}%`} k="Hire rate" />
          </div>
          <div className="flex flex-col gap-2 p-6 text-sm">
            <h2 className="text-[17px] font-bold">Hiring activity</h2>
            <p><strong>{s.posts}</strong> hire post{s.posts === 1 ? '' : 's'} · <strong>{s.openPosts}</strong> open</p>
            <p><strong>{s.creatorsPaid}</strong> creator{s.creatorsPaid === 1 ? '' : 's'} paid</p>
          </div>
          <div className="flex flex-col gap-2 p-6 text-sm">
            <h2 className="text-[17px] font-bold">Verifications</h2>
            <p className="flex items-center gap-2"><Check on={b.verified} /> Email verified</p>
            <p className="flex items-center gap-2"><Check on={s.posts > 0} /> Budget deposited on every post</p>
          </div>
          <div className="flex flex-col gap-2 p-6 text-sm">
            <h2 className="text-[17px] font-bold">Company</h2>
            {b.industry && <p>{INDUSTRY_LABELS[b.industry] || b.industry}</p>}
            <p className="text-muted">Member since {formatDate(b.memberSince || b.createdAt)}</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <section className="card p-6 md:p-8">
            <h2 className="text-xl font-bold">About {b.companyName || 'the brand'}</h2>
            <p className="mt-3 whitespace-pre-line leading-7 text-[#2B2D36]">{b.about || 'This brand hasn\'t written about itself yet.'}</p>
          </section>

          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-end justify-between gap-3 px-6 pt-6 md:px-8">
              <h2 className="text-xl font-bold">Work history</h2>
              <div role="tablist" aria-label="Work history" className="flex gap-5">
                {[['completed', `Completed (${history.completed.length})`], ['progress', `In progress (${history.inProgress.length})`]].map(([k, label]) => (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                    className={`min-h-11 border-b-2 text-sm font-semibold ${tab === k ? 'border-brand text-ink' : 'border-transparent text-muted'}`}>{label}</button>
                ))}
              </div>
            </div>
            {list.length === 0 ? <p className="px-6 py-8 text-muted md:px-8">Nothing here yet.</p> : list.map((o) => (
              <article key={o._id} className="flex flex-col gap-1.5 border-t border-[#EFEFF4] px-6 py-5 md:px-8">
                <div className="flex flex-wrap justify-between gap-2"><strong>{o.title}</strong><span className="text-sm font-semibold">{formatBDT(o.price)}</span></div>
                <div className="flex flex-wrap gap-x-3 text-[13px] text-muted">
                  {o.review ? <span><Stars rating={o.review.rating} /> <strong className="text-ink">{o.review.rating}.0</strong></span> : tab === 'completed' ? <span>No review yet</span> : null}
                  <span>{formatDate(o.at)}</span>
                  {o.review?.creatorName && <span>by {o.review.creatorName}</span>}
                </div>
                {o.review?.comment && <p className="text-sm italic leading-relaxed text-ink-2">"{o.review.comment}"</p>}
              </article>
            ))}
          </section>

          <section id="open-posts" className="card overflow-hidden">
            <h2 className="px-6 pb-3 pt-6 text-xl font-bold md:px-8">Open hire posts ({openPosts.length})</h2>
            {openPosts.length === 0 ? <p className="px-6 pb-6 text-muted md:px-8">No open posts right now.</p> : openPosts.map((p) => {
              const to = workLink(p._id);
              const inner = (
                <>
                  <div className="min-w-0 flex-[999_1_320px]"><strong className="block text-brand">{p.title}</strong><span className="text-[13px] text-muted">{platformList(p.platforms)} · {p.videoCount} × {VIDEO_LENGTH_LABELS[p.videoLength].toLowerCase()} · Closes {formatDate(p.applyBy)}</span></div>
                  <div className="flex-[1_1_150px]"><strong className="block text-lg">{formatBDT(p.price)}</strong><span className="text-[13px] text-muted">per creator, {p.slots} wanted</span></div>
                </>
              );
              return to
                ? <Link key={p._id} to={to} className="flex flex-wrap items-center gap-4 border-t border-[#EFEFF4] px-6 py-4 hover:bg-soft md:px-8">{inner}</Link>
                : <div key={p._id} className="flex flex-wrap items-center gap-4 border-t border-[#EFEFF4] px-6 py-4 md:px-8">{inner}</div>;
            })}
          </section>
          <p className="text-[13px] text-muted">Brands can't share phone numbers, emails or social handles. Talk to them through InfluencerHub messages.</p>
        </div>
      </div>
    </div>
  );
}

const Stat = ({ v, k }) => <div><div className="font-display text-xl font-bold">{v}</div><div className="text-xs text-muted">{k}</div></div>;
const Check = ({ on }) => (
  <svg className={`h-4 w-4 ${on ? 'text-ok' : 'text-[#B5B6BE]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">{on ? <path d="M5 12l5 5L20 7" /> : <path d="M6 6l12 12M18 6L6 18" />}</svg>
);
