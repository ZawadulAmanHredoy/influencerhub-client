import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { cld, formatBDT, formatCount, INDUSTRY_LABELS, platformList, VIDEO_LENGTH_LABELS } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { Badge, POST_STATUS, PROPOSAL_STATUS, errorText } from '../../lib/hire';
import { Alert, EmptyState, PageSpinner, Spinner } from '../../components/ui';

const TABS = [['all', 'All'], ['submitted', 'New'], ['shortlisted', 'Shortlisted'], ['hired', 'Hired'], ['declined', 'Not selected']];

export default function HirePostManage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState('all');
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);

  const post = useQuery({ queryKey: ['hire-post', id], queryFn: () => api(`/hire-posts/${id}`) });
  const proposals = useQuery({
    queryKey: ['hire-post', id, 'proposals'],
    queryFn: () => api(`/hire-posts/${id}/proposals`),
    enabled: post.data?.post?.status !== 'awaiting_payment' && Boolean(post.data),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['hire-post', id] });

  const act = useMutation({
    mutationFn: ({ path, method = 'POST', body }) => api(path, { method, body }),
    onSuccess: (data, vars) => {
      setError(null);
      if (vars.after) vars.after(data);
      refresh();
      qc.invalidateQueries({ queryKey: ['hire-posts'] });
    },
    onError: (err) => setError(errorText(err)),
  });
  const message = useMutation({
    mutationFn: (creatorId) => api('/conversations', { method: 'POST', body: { creatorId } }),
    onSuccess: ({ conversation }) => navigate(`/brand/messages/${conversation._id}`),
    onError: (err) => setError(err.message),
  });

  if (post.isPending) return <PageSpinner />;
  if (post.isError) return <EmptyState title="Hire post not found" action={<Link to="/brand/hire-posts" className="btn-primary">My hire posts</Link>} />;

  const p = post.data.post;
  const slot = p.price + p.brandFee;
  const reserved = p.hiredCount * slot;
  const available = Math.max(0, p.slots - p.hiredCount - p.refundedSlots) * slot;
  const canHire = p.status === 'open';
  const items = (proposals.data?.items || []).filter((x) => tab === 'all' || x.status === tab);
  const payment = params.get('payment');

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <Link to="/brand/hire-posts" className="text-sm font-semibold text-ink-2 hover:text-ink">← My hire posts</Link>
      {payment === 'success' && <Alert kind="success">Deposit received. Your post is live and creators can apply.</Alert>}
      {payment === 'failed' && <Alert>The payment didn't go through. Try again below.</Alert>}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3"><Badge map={POST_STATUS} status={p.status} />
            {p.status !== 'awaiting_payment' && <span className="text-sm font-semibold text-ok">Budget deposited {formatBDT(p.deposit)}</span>}</div>
          <h1 className="mt-2 text-3xl font-bold">{p.title}</h1>
          <p className="mt-1 text-sm text-muted">{INDUSTRY_LABELS[p.industry]} · {platformList(p.platforms)} · {p.videoCount} × {VIDEO_LENGTH_LABELS[p.videoLength].toLowerCase()} · Applications close {formatDate(p.applyBy)} · Deliver by {formatDate(p.deliverBy)}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {p.status === 'awaiting_payment' && (
            <>
              <button type="button" className="btn-primary" disabled={act.isPending} onClick={() => act.mutate({ path: `/hire-posts/${id}/pay`, after: (d) => window.location.assign(d.redirectUrl) })}>Pay deposit {formatBDT(p.deposit)}</button>
              <button type="button" className="btn-outline" disabled={act.isPending} onClick={() => { if (window.confirm('Delete this unpaid post?')) act.mutate({ path: `/hire-posts/${id}`, method: 'DELETE', after: () => navigate('/brand/hire-posts') }); }}>Delete</button>
            </>
          )}
          {['open', 'filled'].includes(p.status) && (
            <>
              <button type="button" className="btn-outline" onClick={() => setEditing((e) => !e)} aria-expanded={editing}>Edit post</button>
              <button type="button" className="btn-outline" disabled={act.isPending} onClick={() => { if (window.confirm('Stop hiring and refund the places you haven\'t filled?')) act.mutate({ path: `/hire-posts/${id}/close` }); }}>Close and refund unused</button>
            </>
          )}
        </div>
      </div>

      {error && <Alert>{error}</Alert>}
      {editing && <EditPost post={p} busy={act.isPending} onSave={(body) => act.mutate({ path: `/hire-posts/${id}`, method: 'PATCH', body, after: () => setEditing(false) })} />}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        <Stat k="Hired" v={`${p.hiredCount} of ${p.slots}`} />
        <Stat k="Applicants" v={p.proposalCount} />
        <Stat k="Reserved for hires" v={formatBDT(reserved)} />
        <Stat k={p.status === 'closed' ? 'Refunded' : 'Still available'} v={formatBDT(p.status === 'closed' ? p.refundedSlots * slot : available)} />
      </div>

      {p.status === 'awaiting_payment' ? (
        <Alert kind="info">Pay the deposit to publish the post. Creators can't see it until then.</Alert>
      ) : (
        <section aria-labelledby="applicants" className="flex flex-col gap-4">
          <h2 id="applicants" className="text-xl font-bold">Applicants</h2>
          <div role="tablist" aria-label="Filter applicants" className="flex flex-wrap gap-2">
            {TABS.map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${tab === k ? 'border-ink bg-ink text-white' : 'border-[#DADAE3] bg-white'}`}>{label}</button>
            ))}
          </div>
          {proposals.isPending ? <div className="flex justify-center py-10 text-brand"><Spinner className="h-7 w-7" /></div> : items.length === 0 ? (
            <EmptyState title={tab === 'all' ? 'No applicants yet' : 'Nobody here'}>{tab === 'all' ? 'Creators can apply until the closing date. You\'ll get a notification for each proposal.' : 'Try another tab.'}</EmptyState>
          ) : items.map((a) => (
            <article key={a._id} className="card flex flex-wrap items-start gap-5 p-5 md:p-6">
              <span className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-brand-tint">{a.creator?.avatarUrl && <img src={cld(a.creator.avatarUrl, 'c_fill,w_112,h_112')} alt="" className="h-full w-full object-cover" />}</span>
              <div className="flex min-w-0 flex-[999_1_380px] flex-col gap-2">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <Link to={`/c/${a.creator?.slug}`} className="text-[17px] font-bold hover:text-brand">{a.creator?.displayName}</Link>
                  <span className="text-[13px] text-muted">{[`${formatCount(a.creator?.totalFollowers)} followers`, a.creator?.ratingCount ? `★ ${a.creator.ratingAvg}` : 'New', `${a.creator?.completedOrders || 0} orders`, a.creator?.city || a.creator?.division].filter(Boolean).join(' · ')}</span>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-2">{a.coverLetter}</p>
                {a.samples?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {a.samples.map((s) => (
                      <a key={s._id} href={s.mediaUrl} target="_blank" rel="noopener noreferrer" className="block h-24 w-[72px] overflow-hidden rounded-lg bg-soft" aria-label={`Sample: ${s.caption || s.platform}`}>
                        {(s.thumbnailUrl || s.mediaType === 'image') && <img src={cld(s.thumbnailUrl || s.mediaUrl, 'c_fill,w_144,h_192')} alt="" className="h-full w-full object-cover" />}
                      </a>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex flex-[1_1_200px] flex-col gap-2">
                <Badge map={PROPOSAL_STATUS} status={a.status} />
                {['submitted', 'shortlisted'].includes(a.status) && (
                  <>
                    <button type="button" className="btn-primary" disabled={!canHire || act.isPending}
                      onClick={() => { if (window.confirm(`Hire ${a.creator?.displayName} for ${formatBDT(p.price)}? This is paid from your deposit.`)) act.mutate({ path: `/hire-posts/${id}/proposals/${a._id}/hire` }); }}>
                      Hire for {formatBDT(p.price)}
                    </button>
                    <button type="button" className="btn-outline" disabled={act.isPending} onClick={() => act.mutate({ path: `/hire-posts/${id}/proposals/${a._id}/shortlist`, body: { on: a.status !== 'shortlisted' } })}>
                      {a.status === 'shortlisted' ? 'Remove from shortlist' : 'Shortlist'}
                    </button>
                    <div className="flex gap-2">
                      <button type="button" className="btn-ghost flex-1" disabled={message.isPending} onClick={() => message.mutate(a.creator._id)}>Message</button>
                      <button type="button" className="btn-ghost flex-1" disabled={act.isPending} onClick={() => act.mutate({ path: `/hire-posts/${id}/proposals/${a._id}/decline` })}>Decline</button>
                    </div>
                  </>
                )}
                {a.order && <Link to={`/brand/orders/${a.order._id}`} className="btn-outline">View order</Link>}
              </div>
            </article>
          ))}
          {!canHire && p.status === 'filled' && <p className="text-sm text-muted">Every place is hired. If a creator declines, the place opens again until the closing date.</p>}
        </section>
      )}
    </div>
  );
}

function Stat({ k, v }) {
  return <div className="card p-4"><div className="text-[13px] text-muted">{k}</div><div className="font-display text-2xl font-bold">{v}</div></div>;
}

function EditPost({ post, onSave, busy }) {
  const [description, setDescription] = useState(post.description);
  const [applyBy, setApplyBy] = useState(post.applyBy.slice(0, 10));
  const [deliverBy, setDeliverBy] = useState(post.deliverBy.slice(0, 10));
  return (
    <form className="card flex flex-col gap-4 p-6" onSubmit={(e) => {
      e.preventDefault();
      onSave({ description, applyBy: new Date(`${applyBy}T23:59:00`).toISOString(), deliverBy: new Date(`${deliverBy}T23:59:00`).toISOString() });
    }}>
      <h2 className="text-lg font-bold">Edit post</h2>
      <div><label htmlFor="ed" className="label">Description</label><textarea id="ed" rows={6} className="input" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="ea" className="label">Applications close</label><input id="ea" type="date" className="input" value={applyBy} min={post.applyBy.slice(0, 10)} onChange={(e) => setApplyBy(e.target.value)} /></div>
        <div><label htmlFor="edl" className="label">Videos delivered by</label><input id="edl" type="date" className="input" value={deliverBy} min={post.deliverBy.slice(0, 10)} onChange={(e) => setDeliverBy(e.target.value)} /></div>
      </div>
      <p className="text-sm text-muted">Dates can only move later, so creators who already applied aren't caught out. The price and number of creators can't change.</p>
      <button type="submit" className="btn-dark self-start" disabled={busy}>Save changes</button>
    </form>
  );
}
