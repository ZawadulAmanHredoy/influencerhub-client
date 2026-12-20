import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT, formatCount, INDUSTRY_LABELS, platformList, VIDEO_LENGTH_LABELS } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { Badge, POST_STATUS, PROPOSAL_STATUS, errorText } from '../../lib/hire';
import { Alert, BusyLabel, ConfirmDialog, EmptyState, ErrorState, Field, FilterPills, PageSkeleton, Skeleton } from '../../components/ui';
import { Icon } from '../../components/icons';
import { CountUp } from '../../components/motion';
import { Avatar, SafeImage } from '../../components/Media';
import LongText from '../../components/LongText';

const TABS = [['all', 'All'], ['submitted', 'New'], ['shortlisted', 'Shortlisted'], ['hired', 'Hired'], ['declined', 'Not selected']];

/** One of the brand's hire posts: the deposit and how it's used, editing, closing, and the applicants to hire from. */
export default function HirePostManage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState('all');
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  // The step waiting for a yes in the confirm dialog: { title, body, label, tone, run }.
  const [ask, setAsk] = useState(null);

  const post = useQuery({ queryKey: ['hire-post', id], queryFn: () => api(`/hire-posts/${id}`) });
  const proposals = useQuery({
    queryKey: ['hire-post', id, 'proposals'],
    queryFn: () => api(`/hire-posts/${id}/proposals`),
    enabled: Boolean(post.data) && post.data.post?.status !== 'awaiting_payment',
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['hire-post', id] });

  const act = useMutation({
    mutationFn: ({ path, method = 'POST', body }) => api(path, { method, body }),
    onSuccess: (data, vars) => {
      setError(null);
      setAsk(null);
      if (vars.after) vars.after(data);
      refresh();
      qc.invalidateQueries({ queryKey: ['hire-posts'] });
    },
    onError: (err) => { setAsk(null); setError(errorText(err)); },
  });
  const message = useMutation({
    mutationFn: (creatorId) => api('/conversations', { method: 'POST', body: { creatorId } }),
    onSuccess: ({ conversation }) => navigate(`/brand/messages/${conversation._id}`),
    onError: (err) => setError(err.message),
  });

  if (post.isPending) return <PageSkeleton shape="detail" />;
  if (post.isError || !post.data) {
    return post.error?.status === 404 || post.error?.status === 403
      ? <EmptyState title="Hire post not found" icon={<Icon name="briefcase" className="h-6 w-6" />} action={<Link to="/brand/hire-posts" className="btn-primary">My hire posts</Link>}>It may have been deleted.</EmptyState>
      : <ErrorState title="Could not load this hire post" onRetry={post.refetch} />;
  }

  const p = post.data.post;
  const slot = p.price + (p.brandFee || 0);
  const reserved = (p.hiredCount || 0) * slot;
  const available = Math.max(0, p.slots - (p.hiredCount || 0) - (p.refundedSlots || 0)) * slot;
  const canHire = p.status === 'open';
  const all = proposals.data?.items || [];
  const items = all.filter((x) => tab === 'all' || x.status === tab);
  const payment = params.get('payment');

  return (
    <div className="flex flex-col gap-6">
      <Link to="/brand/hire-posts" className="group inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" className="h-4 w-4 transition-transform motion-safe:group-hover:-translate-x-0.5" />My hire posts</Link>
      {payment === 'success' && <Alert kind="success">Deposit received. Your post is live and creators can apply.</Alert>}
      {payment === 'failed' && <Alert>The payment didn’t go through. Try again below.</Alert>}

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-[1_1_24rem]">
          <div className="flex flex-wrap items-center gap-3"><Badge map={POST_STATUS} status={p.status} />
            {p.status !== 'awaiting_payment' && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success-fg"><Icon name="lock" className="h-4 w-4" />Budget deposited {formatBDT(p.deposit)}</span>}</div>
          <h1 className="mt-2 text-h1 font-bold break-words">{p.title}</h1>
          <p className="mt-1 text-sm text-muted">{[INDUSTRY_LABELS[p.industry], platformList(p.platforms), `${p.videoCount} × ${(VIDEO_LENGTH_LABELS[p.videoLength] || '').toLowerCase()}`, `Applications close ${formatDate(p.applyBy)}`, `Deliver by ${formatDate(p.deliverBy)}`].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {p.status === 'awaiting_payment' && (
            <>
              <button type="button" className="btn-primary" disabled={act.isPending} onClick={() => act.mutate({ path: `/hire-posts/${id}/pay`, after: (d) => window.location.assign(d.redirectUrl) })}>
                <BusyLabel busy={act.isPending && act.variables?.path?.endsWith('/pay')} busyText="Opening payment…">Pay deposit {formatBDT(p.deposit)}</BusyLabel>
              </button>
              <button type="button" className="btn-outline" disabled={act.isPending}
                onClick={() => setAsk({ title: 'Delete this unpaid post?', body: 'Nobody has seen it yet. This can’t be undone.', label: 'Delete post', tone: 'danger', run: () => act.mutate({ path: `/hire-posts/${id}`, method: 'DELETE', after: () => navigate('/brand/hire-posts') }) })}>
                <Icon name="trash" />Delete
              </button>
            </>
          )}
          {['open', 'filled'].includes(p.status) && (
            <>
              <button type="button" className="btn-outline" onClick={() => setEditing((e) => !e)} aria-expanded={editing}><Icon name="edit" />Edit post</button>
              <button type="button" className="btn-outline" disabled={act.isPending}
                onClick={() => setAsk({ title: 'Close this post?', body: `Creators can’t apply any more, and the ${formatBDT(available)} for places you haven’t filled goes back to you. Hired creators carry on with their orders.`, label: 'Close and refund', tone: 'danger', run: () => act.mutate({ path: `/hire-posts/${id}/close` }) })}>
                Close and refund unused
              </button>
            </>
          )}
        </div>
      </header>

      {error && <Alert>{error}</Alert>}
      {editing && <EditPost post={p} busy={act.isPending} onCancel={() => setEditing(false)} onSave={(body) => act.mutate({ path: `/hire-posts/${id}`, method: 'PATCH', body, after: () => setEditing(false) })} />}

      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3.5">
        <Stat k="Hired" v={<><CountUp value={p.hiredCount || 0} /> of {p.slots}</>} />
        <Stat k="Applicants" v={<CountUp value={p.proposalCount || 0} />} />
        <Stat k="Reserved for hires" v={<CountUp value={reserved} format={formatBDT} />} />
        <Stat k={p.status === 'closed' ? 'Refunded' : 'Still available'} v={<CountUp value={p.status === 'closed' ? (p.refundedSlots || 0) * slot : available} format={formatBDT} />} />
      </dl>

      {p.status === 'awaiting_payment' ? (
        <Alert kind="info">Pay the deposit to publish the post. Creators can’t see it until then.</Alert>
      ) : (
        <section aria-labelledby="applicants" className="flex flex-col gap-4">
          <h2 id="applicants" className="text-h2 font-bold">Applicants</h2>
          <FilterPills label="Filter applicants" options={TABS.map(([k, label]) => [k, k === 'all' || !all.length ? label : `${label} (${all.filter((x) => x.status === k).length})`])} value={tab} onChange={setTab} />
          {proposals.isPending ? (
            <div role="status" className="flex flex-col gap-3"><span className="sr-only">Loading applicants</span>{[0, 1].map((i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}</div>
          ) : proposals.isError && !proposals.data ? <ErrorState title="Could not load applicants" onRetry={proposals.refetch} /> : items.length === 0 ? (
            <EmptyState title={tab === 'all' ? 'No applicants yet' : 'Nobody here'} icon={<Icon name="users" className="h-6 w-6" />}>{tab === 'all' ? 'Creators can apply until the closing date. You’ll get a notification for each proposal.' : 'Try another filter.'}</EmptyState>
          ) : (
            <ul key={tab} className="stagger flex flex-col gap-3">
              {items.map((a) => (
                <li key={a._id} className="card flex flex-wrap items-start gap-[clamp(1rem,3vw,1.25rem)] p-[clamp(1rem,3vw,1.5rem)]">
                  <Avatar src={a.creator?.avatarUrl} name={a.creator?.displayName} className="h-14 w-14" />
                  <div className="flex min-w-0 flex-[999_1_20rem] flex-col gap-2">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <Link to={`/c/${a.creator?.slug}`} className="text-h3 font-bold break-words hover:underline">{a.creator?.displayName || 'Creator'}</Link>
                      <span className="text-xs text-muted">{[`${formatCount(a.creator?.totalFollowers || 0)} followers`, a.creator?.ratingCount ? `${a.creator.ratingAvg} stars` : 'New', `${a.creator?.completedOrders || 0} orders`, a.creator?.city || a.creator?.division].filter(Boolean).join(' · ')}</span>
                    </div>
                    <LongText text={a.coverLetter} lines={5} className="text-sm leading-relaxed text-ink-2" />
                    {a.samples?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {a.samples.map((s) => (
                          <a key={s._id} href={s.mediaUrl} target="_blank" rel="noopener noreferrer" className="group relative block h-24 w-[4.5rem] overflow-hidden rounded-lg bg-brand-tint" aria-label={`Sample: ${s.caption || s.platform}`}>
                            <SafeImage src={s.thumbnailUrl || (s.mediaType === 'image' ? s.mediaUrl : null)} transform="c_fill,w_144,h_192,q_auto,f_auto" className="h-full w-full object-cover transition duration-300 motion-safe:group-hover:scale-105" fallback={<span className="grid h-full place-items-center text-brand-fg"><Icon name="play" className="h-5 w-5" /></span>} />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-[1_1_12rem] flex-col gap-2">
                    <Badge map={PROPOSAL_STATUS} status={a.status} />
                    {['submitted', 'shortlisted'].includes(a.status) && (
                      <>
                        <button type="button" className="btn-primary" disabled={!canHire || act.isPending}
                          onClick={() => setAsk({ title: `Hire ${a.creator?.displayName || 'this creator'}?`, body: `${formatBDT(p.price)} is paid from your deposit and an order starts. The creator then has time to accept.`, label: `Hire for ${formatBDT(p.price)}`, tone: 'primary', run: () => act.mutate({ path: `/hire-posts/${id}/proposals/${a._id}/hire` }) })}>
                          Hire for {formatBDT(p.price)}
                        </button>
                        <button type="button" className="btn-outline" disabled={act.isPending} onClick={() => act.mutate({ path: `/hire-posts/${id}/proposals/${a._id}/shortlist`, body: { on: a.status !== 'shortlisted' } })}>
                          {a.status === 'shortlisted' ? 'Remove from shortlist' : 'Shortlist'}
                        </button>
                        <div className="flex gap-2">
                          <button type="button" className="btn-ghost flex-1" disabled={message.isPending || !a.creator?._id} onClick={() => message.mutate(a.creator._id)}><Icon name="chat" />Message</button>
                          <button type="button" className="btn-ghost flex-1" disabled={act.isPending} onClick={() => act.mutate({ path: `/hire-posts/${id}/proposals/${a._id}/decline` })}>Decline</button>
                        </div>
                      </>
                    )}
                    {a.order && <Link to={`/brand/orders/${a.order._id}`} className="btn-outline">View order</Link>}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!canHire && p.status === 'filled' && <p className="text-sm text-muted">Every place is hired. If a creator declines, the place opens again until the closing date.</p>}
        </section>
      )}

      <ConfirmDialog open={Boolean(ask)} onClose={() => setAsk(null)} onConfirm={() => ask?.run()} busy={act.isPending}
        title={ask?.title || ''} confirmLabel={ask?.label} tone={ask?.tone}>{ask?.body}</ConfirmDialog>
    </div>
  );
}

function Stat({ k, v }) {
  return <div className="card flex flex-col-reverse gap-1 p-4"><dt className="text-xs text-muted">{k}</dt><dd className="font-display text-h2 font-extrabold tabular-nums">{v}</dd></div>;
}

function EditPost({ post, onSave, onCancel, busy }) {
  const [description, setDescription] = useState(post.description);
  const [applyBy, setApplyBy] = useState(post.applyBy.slice(0, 10));
  const [deliverBy, setDeliverBy] = useState(post.deliverBy.slice(0, 10));
  return (
    <form className="card flex animate-rise flex-col gap-4 p-[clamp(1.25rem,4vw,1.5rem)]" onSubmit={(e) => {
      e.preventDefault();
      onSave({ description, applyBy: new Date(`${applyBy}T23:59:00`).toISOString(), deliverBy: new Date(`${deliverBy}T23:59:00`).toISOString() });
    }}>
      <h2 className="text-h3 font-bold">Edit post</h2>
      <Field label="Description" id="ed"><textarea id="ed" rows={6} className="input" value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Applications close" id="ea"><input id="ea" type="date" className="input" value={applyBy} min={post.applyBy.slice(0, 10)} onChange={(e) => setApplyBy(e.target.value)} /></Field>
        <Field label="Videos delivered by" id="edl"><input id="edl" type="date" className="input" value={deliverBy} min={post.deliverBy.slice(0, 10)} onChange={(e) => setDeliverBy(e.target.value)} /></Field>
      </div>
      <p className="text-sm text-muted">Dates can only move later, so creators who already applied aren’t caught out. The price and number of creators can’t change.</p>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn-dark" disabled={busy}><BusyLabel busy={busy} busyText="Saving…">Save changes</BusyLabel></button>
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
