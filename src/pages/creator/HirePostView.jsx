import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT, INDUSTRY_LABELS, NICHES, nicheLabel, platformList, VIDEO_LENGTH_LABELS, CONTENT_TYPE_LABELS, formatCount } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { Badge, PROPOSAL_STATUS, errorText, needsPlan, timeAgo } from '../../lib/hire';
import { useCreatorData } from './useCreatorData';
import { Alert, BusyLabel, ConfirmDialog, EmptyState, ErrorState, PageSkeleton, Skeleton } from '../../components/ui';
import { Icon } from '../../components/icons';
import { prefersReducedMotion } from '../../components/motion';
import { Avatar, SafeImage } from '../../components/Media';
import LongText from '../../components/LongText';

/** One hire post as a creator sees it: the job, the brand behind it, and the proposal form. */
export default function HirePostView() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [applying, setApplying] = useState(false);
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: ['hire-post', id, 'creator'], queryFn: () => api(`/hire-posts/${id}`) });

  if (isPending) return <PageSkeleton shape="detail" />;
  if (isError || !data) {
    return error?.status === 404 || error?.status === 403
      ? <EmptyState title="Hire post not found" icon={<Icon name="briefcase" className="h-6 w-6" />} action={<Link to="/creator/work" className="btn-primary">Find work</Link>}>It may have been closed or deleted by the brand.</EmptyState>
      : <ErrorState title="Could not load this hire post" onRetry={refetch} />;
  }

  const { post: p, activity = {}, brandStats: s = {}, myProposal } = data;
  const brand = p.brandProfile || {};
  const open = p.status === 'open' && new Date(p.applyBy) > new Date();
  const canApply = open && (!myProposal || myProposal.status === 'withdrawn');
  const payout = p.price - (p.creatorFee || 0);
  const facts = [
    [formatBDT(p.price), 'Fixed price per creator', 'money'],
    [`${p.videoCount} video${p.videoCount > 1 ? 's' : ''}`, `${VIDEO_LENGTH_LABELS[p.videoLength]} each`, 'video'],
    [platformList(p.platforms), 'Platforms', 'globe'],
    [formatDate(p.deliverBy), 'Deliver by', 'calendar'],
    [`${p.slots} creator${p.slots > 1 ? 's' : ''}`, 'To be hired', 'users'],
    [p.contentType ? CONTENT_TYPE_LABELS[p.contentType] : 'Any style', 'Content type', 'sparkles'],
  ];
  const fitChips = [
    ...(p.fit?.niches || []).filter((n) => NICHES.includes(n)).map(nicheLabel),
    p.fit?.minFollowers ? `${formatCount(p.fit.minFollowers)}+ followers` : null,
    ...(p.fit?.languages || []),
    p.fit?.division || null,
  ].filter(Boolean);
  const section = 'border-b border-line p-[clamp(1.25rem,4vw,2rem)]';

  return (
    <div className="flex flex-col gap-5">
      <Link to="/creator/work" className="group inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" className="h-4 w-4 transition-transform motion-safe:group-hover:-translate-x-0.5" />Find work</Link>
      <div className="card grid overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]">
        <article className="min-w-0 lg:border-r lg:border-line">
          <section className={section}>
            <h1 className="font-display text-[clamp(1.75rem,1.4rem+1.4vw,2.25rem)] leading-tight font-extrabold tracking-[-0.02em] break-words">{p.title}</h1>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
              <span>Posted {timeAgo(p.createdAt)}</span><span>Bangladesh only</span><span>Applications close {formatDate(p.applyBy)}</span>
            </p>
          </section>
          <section className={section}>
            <LongText text={p.description} lines={10} className="text-[0.9375rem] leading-7 text-ink-2" />
            {p.attachments?.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {p.attachments.map((a) => <li key={a.url}><a href={a.url} target="_blank" rel="noopener noreferrer" className="chip min-h-11 bg-surface-2 text-ink-2 transition hover:bg-surface-3"><Icon name="file" className="h-4 w-4" />{a.name || 'Reference file'}<Icon name="external" className="h-3.5 w-3.5" /></a></li>)}
              </ul>
            )}
          </section>
          <section aria-label="Job details" className={`${section} grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-6`}>
            {facts.map(([v, k, icon]) => (
              <div key={k} className="flex gap-3">
                <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-fg"><Icon name={icon} className="h-5 w-5" /></span>
                <div className="min-w-0"><div className="font-bold break-words">{v}</div><div className="text-xs text-muted">{k}</div></div>
              </div>
            ))}
          </section>
          <section className={section}>
            <h2 className="mb-3 text-h3 font-bold">Industry and preferred creators</h2>
            <div className="flex flex-wrap gap-2">
              <span className="chip bg-brand-tint text-brand-fg">{INDUSTRY_LABELS[p.industry] || p.industry}</span>
              {fitChips.map((c) => <span key={c} className="chip bg-surface-2 text-ink-2">{c}</span>)}
              {fitChips.length === 0 && <span className="text-sm text-muted">Open to any creator.</span>}
            </div>
            <p className="mt-4 text-sm text-ink-2"><strong>Project type:</strong> one-time project</p>
          </section>
          <section className="p-[clamp(1.25rem,4vw,2rem)]">
            <h2 className="mb-3 text-h3 font-bold">Activity on this job</h2>
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3 text-sm">
              <div className="rounded-xl bg-surface-2 p-3"><dt className="text-muted">Proposals</dt><dd className="font-display text-h3 font-bold tabular-nums">{activity.proposals ?? 0}</dd></div>
              <div className="rounded-xl bg-surface-2 p-3"><dt className="text-muted">Brand last looked</dt><dd className="font-semibold">{activity.lastViewedByBrand ? timeAgo(activity.lastViewedByBrand) : 'Not yet'}</dd></div>
              <div className="rounded-xl bg-surface-2 p-3"><dt className="text-muted">Hired</dt><dd className="font-display text-h3 font-bold tabular-nums">{activity.hired ?? 0} of {p.slots}</dd></div>
            </dl>
          </section>
        </article>

        <aside className="flex min-w-0 flex-col border-t border-line lg:border-t-0">
          <section className="flex flex-col gap-3 border-b border-line p-[clamp(1.25rem,4vw,1.5rem)]">
            {myProposal && myProposal.status !== 'withdrawn' ? (
              <>
                <div className="flex items-center justify-between gap-3"><span className="font-semibold">Your proposal</span><Badge map={PROPOSAL_STATUS} status={myProposal.status} /></div>
                {myProposal.order && <Link to={`/creator/orders/${myProposal.order}`} className="btn-primary">Open your order<Icon name="arrowRight" /></Link>}
                {['submitted', 'shortlisted'].includes(myProposal.status) && <Withdraw id={myProposal._id} onDone={() => qc.invalidateQueries({ queryKey: ['hire-post', id] })} />}
              </>
            ) : canApply ? (
              <button type="button" className="btn-primary min-h-12" onClick={() => setApplying(true)} aria-controls="apply-form" aria-expanded={applying}>Apply now</button>
            ) : (
              <span className="flex min-h-12 items-center justify-center rounded-full bg-surface-2 font-semibold text-muted">{p.status === 'filled' ? 'All places hired' : 'Applications closed'}</span>
            )}
            <span className="text-xs text-muted">You receive {formatBDT(payout)} after the {p.creatorFee ? Math.round((p.creatorFee / p.price) * 100) : 10}% commission, once the brand approves your videos.</span>
          </section>
          <section className="flex flex-col gap-3.5 p-[clamp(1.25rem,4vw,1.5rem)]">
            <h2 className="text-h3 font-bold">About the brand</h2>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success-fg"><Icon name="lock" className="h-4 w-4" />Budget deposited</span>
            <Link to={`/brands/${brand._id}`} className="group flex items-center gap-3 rounded-xl">
              <Avatar src={brand.logoUrl} name={brand.companyName} className="h-11 w-11" />
              <span className="font-bold break-words group-hover:underline">{brand.companyName || 'Brand'}</span>
            </Link>
            <BrandLine big={brand.ratingCount ? <span className="inline-flex items-center gap-1"><Icon name="star" className="h-4 w-4 text-brand" />{brand.ratingAvg} of 5</span> : 'No reviews yet'} small={brand.ratingCount ? `${brand.ratingCount} review${brand.ratingCount > 1 ? 's' : ''}` : 'Reviews show after the first job'} />
            {brand.city && <BrandLine big={brand.city} small="Bangladesh" />}
            <BrandLine big={`${s.posts ?? 0} hire post${s.posts === 1 ? '' : 's'}`} small={`${s.hireRate ?? 0}% hire rate, ${s.openPosts ?? 0} open`} />
            <BrandLine big={`${formatBDT(s.totalPaid || 0)} paid`} small={`${s.creatorsPaid ?? 0} creator${s.creatorsPaid === 1 ? '' : 's'} paid`} />
            {brand.createdAt && <span className="text-xs text-muted">Member since {formatDate(brand.createdAt)}</span>}
          </section>
        </aside>
      </div>

      {applying && canApply && <ApplyForm post={p} payout={payout} onCancel={() => setApplying(false)} onDone={() => { setApplying(false); qc.invalidateQueries({ queryKey: ['hire-post', id] }); qc.invalidateQueries({ queryKey: ['hire-posts'] }); }} />}
    </div>
  );
}

const BrandLine = ({ big, small }) => <div className="flex flex-col text-sm"><strong>{big}</strong><span className="text-muted">{small}</span></div>;

function Withdraw({ id, onDone }) {
  const [asking, setAsking] = useState(false);
  const m = useMutation({ mutationFn: () => api(`/hire-posts/proposals/${id}/withdraw`, { method: 'POST' }), onSuccess: () => { setAsking(false); onDone(); } });
  return (
    <>
      <button type="button" className="btn-ghost" disabled={m.isPending} onClick={() => setAsking(true)}>Withdraw proposal</button>
      {m.error && <Alert>{m.error.message}</Alert>}
      <ConfirmDialog open={asking} onClose={() => setAsking(false)} onConfirm={() => m.mutate()} busy={m.isPending} tone="danger" title="Withdraw your proposal?" confirmLabel="Withdraw">
        The brand won’t see it any more. You can apply again while the post is open.
      </ConfirmDialog>
    </>
  );
}

function ApplyForm({ post, payout, onCancel, onDone }) {
  const self = useCreatorData();
  const ref = useRef(null);
  const [cover, setCover] = useState('');
  const [samples, setSamples] = useState([]);
  const send = useMutation({
    mutationFn: () => api(`/hire-posts/${post._id}/proposals`, { method: 'POST', body: { coverLetter: cover.trim(), sampleIds: samples } }),
    onSuccess: onDone,
  });
  // The form opens under the post: bring it into view and put the cursor in the letter.
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    ref.current?.querySelector('textarea')?.focus({ preventScroll: true });
  }, []);
  const portfolio = self.data?.portfolio || [];
  const toggle = (sid) => setSamples((s) => (s.includes(sid) ? s.filter((x) => x !== sid) : s.length < 3 ? [...s, sid] : s));
  const length = cover.trim().length;

  return (
    <section ref={ref} id="apply-form" aria-labelledby="apply-h" className="card flex scroll-mt-24 animate-rise flex-col gap-5 p-[clamp(1.25rem,4vw,2rem)]">
      <h2 id="apply-h" className="text-h2 font-bold">Submit a proposal</h2>
      <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-surface-2 px-4 py-3 text-sm">
        <span>Fixed price set by the brand <strong className="tabular-nums">{formatBDT(post.price)}</strong></span>
        <span className="text-muted">You’ll receive <strong className="text-ink tabular-nums">{formatBDT(payout)}</strong></span>
      </div>
      <div>
        <label htmlFor="cover" className="label">Cover letter</label>
        <textarea id="cover" rows={7} maxLength={2000} className="input" value={cover} onChange={(e) => setCover(e.target.value)} placeholder="Why you’re a good fit, how you’d shoot it, and a past video like it." />
        <p className="mt-1.5 text-sm text-muted">{length < 50 ? `At least 50 characters (${length} so far).` : 'Don’t add phone numbers, emails, links or social handles. Proposals with contact details can’t be sent.'}</p>
      </div>
      <fieldset>
        <legend className="label">Samples from your portfolio (up to 3)</legend>
        {self.isPending ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2.5">{[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-[3/4] rounded-xl" />)}</div>
        ) : portfolio.length === 0 ? (
          <p className="text-sm text-muted">Add videos to your <Link to="/creator/portfolio" className="link">portfolio</Link> to attach samples.</p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2.5">
            {portfolio.map((it) => {
              const on = samples.includes(it._id);
              const full = !on && samples.length >= 3;
              return (
                <label key={it._id} className={`flex cursor-pointer flex-col gap-2 rounded-xl border p-2 text-xs font-semibold transition ${on ? 'border-brand bg-brand-soft ring-1 ring-brand' : 'border-line hover:border-line-strong'} ${full ? 'opacity-50' : ''}`}>
                  <span className="relative aspect-[3/4] overflow-hidden rounded-lg bg-brand-tint">
                    <SafeImage src={it.thumbnailUrl || (it.mediaType === 'image' ? it.mediaUrl : null)} transform="c_fill,w_280,h_372,q_auto,f_auto" className="h-full w-full object-cover" fallback={<span className="grid h-full place-items-center text-brand-fg"><Icon name="video" className="h-6 w-6" /></span>} />
                    {on && <span className="absolute top-1.5 right-1.5 grid h-6 w-6 animate-pop place-items-center rounded-full bg-brand text-on-brand"><Icon name="check" className="h-4 w-4" /></span>}
                  </span>
                  <span className="flex min-h-8 items-center gap-2"><input type="checkbox" checked={on} disabled={full} onChange={() => toggle(it._id)} className="accent-brand" /> <span className="truncate">{it.caption || it.platform}</span></span>
                </label>
              );
            })}
          </div>
        )}
      </fieldset>
      {send.error && (
        needsPlan(send.error)
          ? <Alert>{send.error.message} <Link to="/creator/billing">Renew your plan</Link></Alert>
          : <Alert>{errorText(send.error)}</Alert>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-primary min-h-12" disabled={send.isPending || length < 50} onClick={() => send.mutate()}><BusyLabel busy={send.isPending} busyText="Sending…">Send proposal</BusyLabel></button>
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}
