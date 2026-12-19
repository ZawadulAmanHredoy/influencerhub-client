import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { cld, formatBDT, INDUSTRY_LABELS, NICHES, nicheLabel, platformList, VIDEO_LENGTH_LABELS, CONTENT_TYPE_LABELS, formatCount } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { Badge, PROPOSAL_STATUS, errorText, needsPlan, timeAgo } from '../../lib/hire';
import { useCreatorData } from './useCreatorData';
import { Alert, EmptyState, PageSpinner, Spinner } from '../../components/ui';

const Icon = ({ d }) => (
  <svg className="h-[22px] w-[22px] shrink-0 text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{d}</svg>
);

export default function HirePostView() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [applying, setApplying] = useState(false);
  const { data, isPending, isError } = useQuery({ queryKey: ['hire-post', id, 'creator'], queryFn: () => api(`/hire-posts/${id}`) });

  if (isPending) return <PageSpinner />;
  if (isError) return <EmptyState title="Hire post not found" action={<Link to="/creator/work" className="btn-primary">Find work</Link>} />;

  const { post: p, activity, brandStats: s, myProposal } = data;
  const brand = p.brandProfile || {};
  const open = p.status === 'open' && new Date(p.applyBy) > new Date();
  const canApply = open && (!myProposal || myProposal.status === 'withdrawn');
  const payout = p.price - (p.creatorFee || 0);
  const facts = [
    [formatBDT(p.price), 'Fixed price per creator', <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></>],
    [`${p.videoCount} video${p.videoCount > 1 ? 's' : ''}`, `${VIDEO_LENGTH_LABELS[p.videoLength]} each`, <><rect x="3" y="5" width="14" height="14" rx="2" /><path d="M17 10l4-2v8l-4-2" /></>],
    [platformList(p.platforms), 'Platforms', <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>],
    [formatDate(p.deliverBy), 'Deliver by', <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>],
    [`${p.slots} creator${p.slots > 1 ? 's' : ''}`, 'To be hired', <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2.2.6 3.5 2.8 3.5 6" /></>],
    [p.contentType ? CONTENT_TYPE_LABELS[p.contentType] : 'Any style', 'Content type', <path d="M4 7h16v13H4zM9 7V4h6v3" />],
  ];
  const fitChips = [
    ...(p.fit?.niches || []).filter((n) => NICHES.includes(n)).map(nicheLabel),
    p.fit?.minFollowers ? `${formatCount(p.fit.minFollowers)}+ followers` : null,
    ...(p.fit?.languages || []),
    p.fit?.division || null,
  ].filter(Boolean);

  return (
    <div className="flex max-w-6xl flex-col gap-5">
      <Link to="/creator/work" className="text-sm font-semibold text-ink-2 hover:text-ink">← Find work</Link>
      <div className="card flex flex-wrap overflow-hidden">
        <article className="min-w-0 flex-[999_1_600px] md:border-r md:border-line">
          <section className="border-b border-line p-6 md:px-8">
            <h1 className="text-[28px] font-bold leading-tight">{p.title}</h1>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
              <span>Posted {timeAgo(p.createdAt)}</span><span>Bangladesh only</span><span>Applications close {formatDate(p.applyBy)}</span>
            </p>
          </section>
          <section className="border-b border-line p-6 md:px-8">
            <p className="whitespace-pre-line text-[15px] leading-7 text-[#2B2D36]">{p.description}</p>
            {p.attachments?.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {p.attachments.map((a) => <li key={a.url}><a href={a.url} target="_blank" rel="noopener noreferrer" className="chip border border-line bg-soft py-2 text-ink-2">{a.name || 'Reference file'}</a></li>)}
              </ul>
            )}
          </section>
          <section aria-label="Job details" className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-6 border-b border-line p-6 md:px-8">
            {facts.map(([v, k, icon]) => (
              <div key={k} className="flex gap-3"><Icon d={icon} /><div><div className="font-bold">{v}</div><div className="text-[13px] text-muted">{k}</div></div></div>
            ))}
          </section>
          <section className="border-b border-line px-6 py-5 text-[15px] md:px-8"><strong>Project type:</strong> <span className="text-ink-2">One-time project</span></section>
          <section className="border-b border-line p-6 md:px-8">
            <h2 className="mb-3 text-lg font-bold">Industry and preferred creators</h2>
            <div className="flex flex-wrap gap-2">
              <span className="chip bg-brand-tint py-1.5 text-brand-dark">{INDUSTRY_LABELS[p.industry]}</span>
              {fitChips.map((c) => <span key={c} className="chip border border-line bg-soft py-1.5 text-ink-2">{c}</span>)}
            </div>
          </section>
          <section className="p-6 md:px-8">
            <h2 className="mb-3 text-lg font-bold">Activity on this job</h2>
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex gap-1.5"><dt className="text-muted">Proposals:</dt><dd className="font-semibold">{activity.proposals}</dd></div>
              <div className="flex gap-1.5"><dt className="text-muted">Last viewed by brand:</dt><dd className="font-semibold">{activity.lastViewedByBrand ? timeAgo(activity.lastViewedByBrand) : 'Not yet'}</dd></div>
              <div className="flex gap-1.5"><dt className="text-muted">Hired:</dt><dd className="font-semibold">{activity.hired} of {p.slots}</dd></div>
            </dl>
          </section>
        </article>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col border-t border-line md:border-t-0">
          <section className="flex flex-col gap-3 border-b border-line p-6">
            {myProposal && myProposal.status !== 'withdrawn' ? (
              <>
                <div className="flex items-center justify-between"><span className="font-semibold">Your proposal</span><Badge map={PROPOSAL_STATUS} status={myProposal.status} /></div>
                {myProposal.order && <Link to={`/creator/orders/${myProposal.order}`} className="btn-primary rounded-full">Open your order</Link>}
                {['submitted', 'shortlisted'].includes(myProposal.status) && <Withdraw id={myProposal._id} onDone={() => qc.invalidateQueries({ queryKey: ['hire-post', id] })} />}
              </>
            ) : canApply ? (
              <button type="button" className="btn-primary min-h-12 rounded-full" onClick={() => setApplying(true)} aria-controls="apply-form">Apply now</button>
            ) : (
              <span className="flex min-h-12 items-center justify-center rounded-full bg-soft font-semibold text-muted">{p.status === 'filled' ? 'All places hired' : 'Applications closed'}</span>
            )}
            <span className="text-[13px] text-muted">You receive {formatBDT(payout)} after the {p.creatorFee ? Math.round((p.creatorFee / p.price) * 100) : 10}% commission, once the brand approves your videos.</span>
          </section>
          <section className="flex flex-col gap-3.5 p-6">
            <h2 className="text-[17px] font-bold">About the brand</h2>
            <span className="flex items-center gap-2 text-sm font-semibold text-ok">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>Budget deposited
            </span>
            <div className="flex items-center gap-3">
              <span className="h-11 w-11 shrink-0 overflow-hidden rounded-[10px] bg-soft">{brand.logoUrl && <img src={cld(brand.logoUrl, 'c_fill,w_88,h_88')} alt="" className="h-full w-full object-cover" />}</span>
              <Link to={`/brands/${brand._id}`} className="font-bold text-brand hover:underline">{brand.companyName || 'Brand'}</Link>
            </div>
            <BrandLine big={brand.ratingCount ? `★ ${brand.ratingAvg} of 5` : 'No reviews yet'} small={brand.ratingCount ? `${brand.ratingCount} review${brand.ratingCount > 1 ? 's' : ''}` : 'Reviews show after the first job'} />
            {brand.city && <BrandLine big={brand.city} small="Bangladesh" />}
            <BrandLine big={`${s.posts} hire post${s.posts === 1 ? '' : 's'}`} small={`${s.hireRate ?? 0}% hire rate, ${s.openPosts} open`} />
            <BrandLine big={`${formatBDT(s.totalPaid)} paid`} small={`${s.creatorsPaid} creator${s.creatorsPaid === 1 ? '' : 's'} paid`} />
            <span className="text-[13px] text-muted">Member since {formatDate(brand.createdAt)}</span>
          </section>
        </aside>
      </div>

      {applying && canApply && <ApplyForm post={p} payout={payout} onCancel={() => setApplying(false)} onDone={() => { setApplying(false); qc.invalidateQueries({ queryKey: ['hire-post', id] }); qc.invalidateQueries({ queryKey: ['hire-posts'] }); }} />}
    </div>
  );
}

const BrandLine = ({ big, small }) => <div className="flex flex-col text-sm"><strong>{big}</strong><span className="text-muted">{small}</span></div>;

function Withdraw({ id, onDone }) {
  const m = useMutation({ mutationFn: () => api(`/hire-posts/proposals/${id}/withdraw`, { method: 'POST' }), onSuccess: onDone });
  return <button type="button" className="btn-ghost" disabled={m.isPending} onClick={() => { if (window.confirm('Withdraw your proposal?')) m.mutate(); }}>Withdraw proposal</button>;
}

function ApplyForm({ post, payout, onCancel, onDone }) {
  const self = useCreatorData();
  const [cover, setCover] = useState('');
  const [samples, setSamples] = useState([]);
  const send = useMutation({
    mutationFn: () => api(`/hire-posts/${post._id}/proposals`, { method: 'POST', body: { coverLetter: cover.trim(), sampleIds: samples } }),
    onSuccess: onDone,
  });
  const portfolio = self.data?.portfolio || [];
  const toggle = (sid) => setSamples((s) => (s.includes(sid) ? s.filter((x) => x !== sid) : s.length < 3 ? [...s, sid] : s));

  return (
    <section id="apply-form" aria-labelledby="apply-h" className="card flex flex-col gap-5 p-6 md:p-8">
      <h2 id="apply-h" className="text-2xl font-bold">Submit a proposal</h2>
      <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-soft px-4 py-3 text-sm">
        <span>Fixed price set by the brand <strong>{formatBDT(post.price)}</strong></span>
        <span className="text-muted">You'll receive <strong className="text-ink">{formatBDT(payout)}</strong></span>
      </div>
      <div>
        <label htmlFor="cover" className="label">Cover letter</label>
        <textarea id="cover" rows={7} maxLength={2000} className="input" value={cover} onChange={(e) => setCover(e.target.value)} placeholder="Why you're a good fit, how you'd shoot it, and a past video like it." />
        <p className="mt-1.5 text-sm text-muted">{cover.trim().length < 50 ? `At least 50 characters (${cover.trim().length} so far).` : 'Don\'t add phone numbers, emails, links or social handles. Proposals with contact details can\'t be sent.'}</p>
      </div>
      <fieldset>
        <legend className="label">Samples from your portfolio (up to 3)</legend>
        {self.isPending ? <Spinner /> : portfolio.length === 0 ? (
          <p className="text-sm text-muted">Add videos to your <Link to="/creator/portfolio" className="font-semibold text-brand">portfolio</Link> to attach samples.</p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2.5">
            {portfolio.map((it) => {
              const on = samples.includes(it._id);
              return (
                <label key={it._id} className={`flex flex-col gap-2 rounded-xl p-2 text-[13px] font-semibold ${on ? 'border-[1.5px] border-brand bg-brand-soft' : 'border border-[#DADAE3]'}`}>
                  <span className="aspect-[3/4] overflow-hidden rounded-lg bg-brand-tint">{(it.thumbnailUrl || it.mediaType === 'image') && <img src={cld(it.thumbnailUrl || it.mediaUrl, 'c_fill,w_280,h_372')} alt="" className="h-full w-full object-cover" />}</span>
                  <span className="flex min-h-8 items-center gap-2"><input type="checkbox" checked={on} onChange={() => toggle(it._id)} /> <span className="truncate">{it.caption || it.platform}</span></span>
                </label>
              );
            })}
          </div>
        )}
      </fieldset>
      {send.error && (
        needsPlan(send.error)
          ? <Alert>{send.error.message} <Link to="/creator/billing" className="font-semibold underline">Renew your plan</Link></Alert>
          : <Alert>{errorText(send.error)}</Alert>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-primary min-h-12 rounded-full px-7" disabled={send.isPending || cover.trim().length < 50} onClick={() => send.mutate()}>{send.isPending ? <Spinner /> : 'Send proposal'}</button>
        <button type="button" className="btn-ghost rounded-full" onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}
