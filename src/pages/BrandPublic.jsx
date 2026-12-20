import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { formatBDT, INDUSTRY_LABELS, platformList, VIDEO_LENGTH_LABELS } from '../lib/format';
import { formatDate } from '../lib/orders';
import { useAuth } from '../auth/AuthProvider';
import { EmptyState, ErrorState, PageSkeleton, VerifiedBadge } from '../components/ui';
import { Icon, Stars } from '../components/icons';
import { useIndicator } from '../components/motion';
import { Avatar } from '../components/Media';
import LongText from '../components/LongText';

/** A brand's profile as creators see it: who they are, how they've hired and paid, and their open hire posts. No contact details. */
export default function BrandPublic() {
  const { id } = useParams();
  const { account } = useAuth();
  const [tab, setTab] = useState('completed');
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: ['brand-public', id], queryFn: () => api(`/brands/${id}`) });
  const [tabsRef, indicator] = useIndicator('[aria-selected="true"]', [tab, Boolean(data)]);

  if (isPending) return <PageSkeleton shape="profile" page />;
  if (isError || !data) {
    return (
      <div className="page max-w-[36rem] py-16">
        {error?.status === 404
          ? <EmptyState title="Brand not found" icon={<Icon name="building" className="h-6 w-6" />}>This brand page doesn’t exist, or the brand has left InfluencerHub.</EmptyState>
          : <ErrorState title="Could not load this brand" onRetry={refetch} />}
      </div>
    );
  }

  const { brand: b, stats: s, openPosts = [], history = { completed: [], inProgress: [] } } = data;
  const workLink = (postId) => (account?.role === 'creator' ? `/creator/work/${postId}` : null);
  const list = tab === 'completed' ? history.completed : history.inProgress;
  const localTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' });

  return (
    <div className="page flex flex-col gap-[clamp(1rem,2.5vw,1.5rem)] py-[clamp(1.5rem,4vw,2.5rem)]">
      <section className="card flex animate-rise flex-wrap items-center gap-[clamp(1rem,3vw,1.5rem)] p-[clamp(1.25rem,4vw,2rem)]">
        <span className="relative shrink-0">
          <Avatar src={b.logoUrl} name={b.companyName} loading="eager" transform="c_fill,w_200,h_200,q_auto,f_auto" className="h-[clamp(4.5rem,12vw,5.5rem)] w-[clamp(4.5rem,12vw,5.5rem)] text-[1.5rem]" />
          {b.verified && <VerifiedBadge className="absolute right-0 bottom-0 h-6 w-6 shadow-card" />}
        </span>
        <div className="flex min-w-0 flex-[999_1_18rem] flex-col gap-1.5">
          <h1 className="text-h1 font-bold break-words">{b.companyName || 'Brand'}</h1>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted"><Icon name="pin" className="h-4 w-4" />{[b.city, 'Bangladesh'].filter(Boolean).join(', ')} · {localTime} local time</p>
          <p className="flex flex-wrap items-center gap-x-2 text-sm">
            {b.ratingCount ? <><Stars value={Math.round(b.ratingAvg)} /><strong className="tabular-nums">{b.ratingAvg}</strong><span className="text-muted">from {b.ratingCount} creator review{b.ratingCount > 1 ? 's' : ''}</span></> : <span className="text-muted">No reviews yet</span>}
          </p>
        </div>
        {openPosts.length > 0 && <a href="#open-posts" className="btn-primary">See open hire posts<Icon name="arrowRight" /></a>}
      </section>

      <div className="grid items-start gap-[clamp(1rem,2.5vw,1.5rem)] lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)]">
        <aside className="card flex min-w-0 flex-col divide-y divide-line">
          <dl className="grid grid-cols-3 gap-2 p-[clamp(1rem,3vw,1.5rem)] text-center">
            <Stat v={formatBDT(s.totalPaid)} k="Paid to creators" />
            <Stat v={s.hires} k="Hires" />
            <Stat v={s.hireRate == null ? 'None yet' : `${s.hireRate}%`} k="Hire rate" />
          </dl>
          <div className="flex flex-col gap-2 p-[clamp(1rem,3vw,1.5rem)] text-sm">
            <h2 className="text-h3 font-bold">Hiring activity</h2>
            <p><strong>{s.posts}</strong> hire post{s.posts === 1 ? '' : 's'} · <strong>{s.openPosts}</strong> open</p>
            <p><strong>{s.creatorsPaid}</strong> creator{s.creatorsPaid === 1 ? '' : 's'} paid</p>
          </div>
          <div className="flex flex-col gap-2 p-[clamp(1rem,3vw,1.5rem)] text-sm">
            <h2 className="text-h3 font-bold">Verifications</h2>
            <p className="flex items-center gap-2"><Check on={b.verified} />Email verified</p>
            <p className="flex items-center gap-2"><Check on={s.posts > 0} />Budget deposited on every post</p>
          </div>
          <div className="flex flex-col gap-2 p-[clamp(1rem,3vw,1.5rem)] text-sm">
            <h2 className="text-h3 font-bold">Company</h2>
            {b.industry && <p>{INDUSTRY_LABELS[b.industry] || b.industry}</p>}
            <p className="text-muted">Member since {formatDate(b.memberSince || b.createdAt)}</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-[clamp(1rem,2.5vw,1.5rem)]">
          <section className="card p-[clamp(1.25rem,4vw,2rem)]">
            <h2 className="text-h2 font-bold">About {b.companyName || 'the brand'}</h2>
            {b.about ? <LongText text={b.about} lines={8} className="mt-3 leading-7 text-ink-2" /> : <p className="mt-3 text-muted">This brand hasn’t written about itself yet.</p>}
          </section>

          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-end justify-between gap-3 px-[clamp(1.25rem,4vw,2rem)] pt-[clamp(1.25rem,4vw,1.75rem)]">
              <h2 className="text-h2 font-bold">Work history</h2>
              <div ref={tabsRef} role="tablist" aria-label="Work history" className="relative flex gap-5">
                {indicator('h-0.5! top-auto! bottom-0 rounded-full bg-brand')}
                {[['completed', `Completed (${history.completed.length})`], ['progress', `In progress (${history.inProgress.length})`]].map(([k, label]) => (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                    className={`min-h-11 text-sm font-semibold transition-colors ${tab === k ? 'text-ink' : 'text-muted hover:text-ink'}`}>{label}</button>
                ))}
              </div>
            </div>
            {list.length === 0 ? <p className="px-[clamp(1.25rem,4vw,2rem)] py-8 text-muted">Nothing here yet.</p> : (
              <ul key={tab} className="stagger mt-3">
                {list.map((o) => (
                  <li key={o._id} className="flex flex-col gap-1.5 border-t border-line px-[clamp(1.25rem,4vw,2rem)] py-4">
                    <div className="flex flex-wrap justify-between gap-2"><strong className="break-words">{o.title}</strong><span className="font-display font-bold tabular-nums">{formatBDT(o.price)}</span></div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      {o.review ? <span className="inline-flex items-center gap-1.5"><Stars value={o.review.rating} className="h-3.5 w-3.5" /><strong className="text-ink">{o.review.rating}.0</strong></span> : tab === 'completed' ? <span>No review yet</span> : null}
                      <span>{formatDate(o.at)}</span>
                      {o.review?.creatorName && <span>by {o.review.creatorName}</span>}
                    </div>
                    {o.review?.comment && <p className="text-sm leading-relaxed break-words text-ink-2 italic">“{o.review.comment}”</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="open-posts" className="card scroll-mt-24 overflow-hidden">
            <h2 className="px-[clamp(1.25rem,4vw,2rem)] pt-[clamp(1.25rem,4vw,1.75rem)] pb-3 text-h2 font-bold">Open hire posts ({openPosts.length})</h2>
            {openPosts.length === 0 ? <p className="px-[clamp(1.25rem,4vw,2rem)] pb-6 text-muted">No open posts right now.</p> : openPosts.map((p) => {
              const to = workLink(p._id);
              const inner = (
                <>
                  <span className="min-w-0 flex-[999_1_18rem]">
                    <strong className="block break-words">{p.title}</strong>
                    <span className="text-xs text-muted">{platformList(p.platforms)} · {p.videoCount} × {(VIDEO_LENGTH_LABELS[p.videoLength] || '').toLowerCase()} · Closes {formatDate(p.applyBy)}</span>
                  </span>
                  <span className="flex-[1_1_9rem]">
                    <strong className="block font-display text-h3 tabular-nums">{formatBDT(p.price)}</strong>
                    <span className="text-xs text-muted">per creator, {p.slots} wanted</span>
                  </span>
                  {to && <Icon name="chevronRight" className="h-5 w-5 text-muted transition motion-safe:group-hover:translate-x-0.5 group-hover:text-ink" />}
                </>
              );
              const cls = 'flex flex-wrap items-center gap-4 border-t border-line px-[clamp(1.25rem,4vw,2rem)] py-4';
              return to
                ? <Link key={p._id} to={to} className={`group ${cls} transition hover:bg-surface-2`}>{inner}</Link>
                : <div key={p._id} className={cls}>{inner}</div>;
            })}
          </section>
          <p className="flex items-start gap-2 text-xs text-muted"><Icon name="shield" className="h-4 w-4 shrink-0" />Brands can’t share phone numbers, emails or social handles. Talk to them through InfluencerHub messages.</p>
        </div>
      </div>
    </div>
  );
}

const Stat = ({ v, k }) => <div className="flex min-w-0 flex-col-reverse gap-0.5"><dt className="text-xs text-muted">{k}</dt><dd className="font-display text-h3 font-bold break-words tabular-nums">{v}</dd></div>;
const Check = ({ on }) => <Icon name={on ? 'checkCircle' : 'close'} className={`h-5 w-5 ${on ? 'text-brand-fg' : 'text-subtle'}`} label={on ? 'Yes' : 'Not yet'} />;
