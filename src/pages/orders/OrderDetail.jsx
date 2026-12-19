import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { uploadMedia } from '../../lib/upload';
import { formatBDT, PLATFORM_LABELS } from '../../lib/format';
import { STEPS, StatusBadge, formatDate, formatDateTime, stepIndex, statusLabel, timeLeft } from '../../lib/orders';
import { Alert, EmptyState, Field, PageSpinner, Spinner } from '../../components/ui';
import ChatPanel from '../../components/ChatPanel';

function useAction(id) {
  const qc = useQueryClient();
  const [error, setError] = useState(null);
  const m = useMutation({
    mutationFn: ({ path, body }) => api(`/orders/${id}/${path}`, { method: 'POST', body }),
    onSuccess: () => { setError(null); qc.invalidateQueries({ queryKey: ['order', id] }); qc.invalidateQueries({ queryKey: ['orders'] }); qc.invalidateQueries({ queryKey: ['wallet'] }); },
    onError: (e) => setError(e.details?.map((d) => d.message).join('; ') || e.message),
  });
  return { run: (path, body) => m.mutate({ path, body }), busy: m.isPending, error };
}

function Card({ title, children, tone }) {
  const tones = { default: 'bg-white', green: 'bg-[#EEF8F3]', amber: 'bg-[#FFF8EA]' };
  return (
    <section className={`flex flex-col gap-4 rounded-2xl border border-line p-6 ${tones[tone || 'default']}`}>
      {title && <h2 className="text-lg font-bold">{title}</h2>}
      {children}
    </section>
  );
}

function Steps({ status }) {
  const at = stepIndex(status);
  if (at < 0) return null;
  return (
    <ol aria-label="Order progress" className="card grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
      {STEPS.map((label, i) => (
        <li key={label} className={`flex items-center gap-2.5 text-sm font-semibold ${i <= at ? 'text-ink' : 'text-[#6B6D78]'}`}>
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] text-white ${i <= at ? 'bg-brand' : 'bg-[#7A7C88]'}`}>{i + 1}</span>
          {label}{i <= at && <span className="sr-only"> (done)</span>}
        </li>
      ))}
    </ol>
  );
}

function DeliverForm({ order, act }) {
  const [note, setNote] = useState('');
  const [files, setFiles] = useState([]);
  const [progress, setProgress] = useState(null);
  const [upErr, setUpErr] = useState(null);

  async function addFile(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 200 * 1024 * 1024) return setUpErr('Files must be under 200 MB.');
    setUpErr(null);
    setProgress(0);
    try {
      const r = await uploadMedia(f, 'delivery', setProgress);
      setFiles((x) => [...x, { url: r.url, publicId: r.publicId, mediaType: ['video', 'image'].includes(r.resourceType) ? r.resourceType : 'raw', name: f.name }]);
    } catch (err) {
      setUpErr(err.message);
    } finally {
      setProgress(null);
    }
  }

  return (
    <Card title={order.status === 'revision_requested' ? 'Deliver the revision' : 'Deliver your work'}>
      {order.status === 'revision_requested' && order.revisionNotes?.length > 0 && (
        <Alert kind="warn"><strong>What the brand wants changed:</strong> {order.revisionNotes[order.revisionNotes.length - 1].note}</Alert>
      )}
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); act.run('deliver', { note: note.trim(), files }); }}>
        <Field label="Note for the brand" id="dnote" hint="Attach at least one file below, or paste the link to the live post here.">
          <textarea id="dnote" rows={4} required minLength={2} maxLength={2000} className="input" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <div>
          <span className="label">Files</span>
          <ul className="mb-2 flex flex-col gap-1 text-sm">
            {files.map((f, i) => (
              <li key={f.publicId} className="flex items-center justify-between gap-2 rounded-lg bg-soft px-3 py-2">
                <span className="truncate">{f.name}</span>
                <button type="button" className="font-semibold text-red-700" onClick={() => setFiles(files.filter((_, j) => j !== i))}>Remove</button>
              </li>
            ))}
          </ul>
          <label className="btn-outline cursor-pointer">
            {progress !== null ? <><Spinner className="h-4 w-4" />Uploading {progress}%</> : 'Add a file'}
            <input type="file" className="sr-only" onChange={addFile} disabled={progress !== null || files.length >= 10} />
          </label>
          {upErr && <p className="mt-1.5 text-sm text-red-700" role="alert">{upErr}</p>}
        </div>
        {act.error && <Alert>{act.error}</Alert>}
        <button type="submit" className="btn-primary self-start" disabled={act.busy || progress !== null}>{act.busy ? <Spinner /> : 'Send delivery'}</button>
      </form>
    </Card>
  );
}

function Stars({ value, onChange }) {
  return (
    <div className="flex gap-2" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onChange(n)}
          className={`h-11 w-11 rounded-[10px] border text-xl ${n <= value ? 'border-sun bg-[#FFF1D6] text-[#B86E00]' : 'border-[#DADAE3] bg-white text-[#B5B6BF]'}`}>★</button>
      ))}
    </div>
  );
}

function BrandActions({ order, act }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState(null);
  const [text, setText] = useState('');
  const left = order.package.revisions - order.revisionsUsed;

  if (order.status === 'awaiting_payment') {
    return (
      <Card title="Finish your payment" tone="amber">
        <p className="text-sm text-ink-2">The creator only sees this order after you pay.</p>
        {act.error && <Alert>{act.error}</Alert>}
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-primary" onClick={async () => {
            const { redirectUrl } = await api(`/orders/${order._id}/pay`, { method: 'POST' });
            const url = new URL(redirectUrl, window.location.origin);
            if (url.origin === window.location.origin) navigate(url.pathname); else window.location.assign(redirectUrl);
          }}>Pay {formatBDT(order.total)}</button>
          <button type="button" className="btn-ghost" onClick={() => act.run('cancel')} disabled={act.busy}>Cancel order</button>
        </div>
      </Card>
    );
  }
  if (order.status === 'delivered') {
    return (
      <Card title="Review the delivery" tone="amber">
        <p className="text-sm text-ink-2">If you don't respond by {formatDate(order.autoApproveAt)}, the order is approved automatically. Revisions used: {order.revisionsUsed} of {order.package.revisions}.</p>
        {mode === 'revision' || mode === 'dispute' ? (
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); act.run(mode, mode === 'revision' ? { note: text.trim() } : { reason: text.trim() }); }}>
            <Field label={mode === 'revision' ? 'What should change?' : 'What went wrong?'} id="why">
              <textarea id="why" rows={3} required minLength={mode === 'revision' ? 5 : 10} className="input" value={text} onChange={(e) => setText(e.target.value)} />
            </Field>
            {act.error && <Alert>{act.error}</Alert>}
            <div className="flex gap-3">
              <button type="submit" className={mode === 'revision' ? 'btn-dark' : 'btn bg-[#B42318] text-white'} disabled={act.busy}>{mode === 'revision' ? 'Send revision request' : 'Open dispute'}</button>
              <button type="button" className="btn-ghost" onClick={() => setMode(null)}>Back</button>
            </div>
          </form>
        ) : (
          <>
            {act.error && <Alert>{act.error}</Alert>}
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn bg-ok text-white hover:bg-[#13603F]" disabled={act.busy} onClick={() => window.confirm(`Approve and release ${formatBDT(order.price)} to the creator? This can't be undone.`) && act.run('approve')}>Approve and pay creator</button>
              <button type="button" className="btn-outline" disabled={left <= 0} onClick={() => { setText(''); setMode('revision'); }}>Request revision{left <= 0 ? ' (none left)' : ''}</button>
              <button type="button" className="btn-ghost text-[#B42318]" onClick={() => { setText(''); setMode('dispute'); }}>Open a dispute</button>
            </div>
          </>
        )}
      </Card>
    );
  }
  if (order.status === 'completed' && !order.reviewed) {
    return <ReviewForm act={act} title="Approved. The creator has been paid." prompt="How was working with this creator?" />;
  }
  return null;
}

function ReviewForm({ act, title, prompt }) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  return (
    <Card title={title} tone="green">
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); act.run('review', { rating, comment: text.trim() || undefined }); }}>
        <span className="text-sm text-ink-2">{prompt}</span>
        <Stars value={rating} onChange={setRating} />
        <label className="sr-only" htmlFor="rv">Comment</label>
        <textarea id="rv" rows={3} maxLength={1000} className="input" placeholder="Share a few words (optional). Don't include contact details." value={text} onChange={(e) => setText(e.target.value)} />
        <p className="text-xs text-muted">Your review stays hidden until the other side reviews too, or 14 days pass.</p>
        {act.error && <Alert>{act.error}</Alert>}
        <button type="submit" className="btn-dark self-start" disabled={!rating || act.busy}>Post review</button>
      </form>
    </Card>
  );
}

function ReviewCard({ title, review, pendingText }) {
  return (
    <Card title={title}>
      {review ? (
        <>
          <p className="text-lg text-[#B86E00]" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}<span className="text-[#D5D6DD]">{'★'.repeat(5 - review.rating)}</span></p>
          {review.comment && <p className="text-ink-2">{review.comment}</p>}
          {!review.public && <p className="text-xs text-muted">Hidden from others until both sides review, or until {formatDate(review.publicAt)}.</p>}
        </>
      ) : <p className="text-sm text-muted">{pendingText}</p>}
    </Card>
  );
}

function CreatorActions({ order, act }) {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  if (order.status === 'pending_acceptance') {
    return (
      <Card title="New order request" tone="amber">
        <p className="text-sm text-ink-2">Respond within {timeLeft(order.acceptBy)}. If you accept, it's due {order.package.deliveryDays} days from now. You earn {formatBDT(order.creatorPayout)}.</p>
        {act.error && <Alert>{act.error}</Alert>}
        {declining ? (
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); act.run('decline', { reason: reason.trim() || undefined }); }}>
            <Field label="Reason (optional, the brand sees this)" id="dr"><input id="dr" maxLength={500} className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
            <div className="flex gap-3"><button type="submit" className="btn-dark" disabled={act.busy}>Decline order</button><button type="button" className="btn-ghost" onClick={() => setDeclining(false)}>Back</button></div>
          </form>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-primary" disabled={act.busy} onClick={() => act.run('accept')}>Accept order</button>
            <button type="button" className="btn-outline" onClick={() => setDeclining(true)}>Decline</button>
          </div>
        )}
      </Card>
    );
  }
  if (order.status === 'in_progress' || order.status === 'revision_requested') return <DeliverForm order={order} act={act} />;
  if (order.status === 'completed' && !order.creatorReviewed) {
    return <ReviewForm act={act} title="Completed. Your earnings are on their way." prompt="How was working with this brand?" />;
  }
  return null;
}

function AdminResolve({ order, id }) {
  const qc = useQueryClient();
  const [note, setNote] = useState('');
  const [error, setError] = useState(null);
  const m = useMutation({
    mutationFn: (resolution) => api(`/admin/orders/${id}/resolve`, { method: 'POST', body: { resolution, note: note.trim() } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['order', id] }),
    onError: (e) => setError(e.message),
  });
  if (order.status !== 'disputed') return null;
  return (
    <Card title="Resolve dispute" tone="amber">
      <p className="text-sm"><strong>Opened by the {order.dispute?.openedBy}:</strong> {order.dispute?.reason}</p>
      <Field label="Decision note (both sides see this)" id="an"><textarea id="an" rows={3} className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn bg-ok text-white" disabled={m.isPending || note.trim().length < 3} onClick={() => m.mutate('release')}>Pay the creator</button>
        <button type="button" className="btn-outline" disabled={m.isPending || note.trim().length < 3} onClick={() => window.confirm('Refund the brand in full?') && m.mutate('refund')}>Refund the brand</button>
      </div>
    </Card>
  );
}

function FileLink({ f }) {
  if (f.mediaType === 'video') return <video src={f.url} controls preload="metadata" playsInline className="aspect-[9/16] w-full max-w-[240px] rounded-xl bg-black object-cover" />;
  if (f.mediaType === 'image') return <a href={f.url} target="_blank" rel="noopener noreferrer"><img src={f.url} alt={f.name || 'Delivered image'} className="aspect-[9/16] w-full max-w-[240px] rounded-xl object-cover" /></a>;
  return <a href={f.url} target="_blank" rel="noopener noreferrer" className="btn-outline">{f.name || 'Download file'}</a>;
}

export default function OrderDetail({ side: routeSide }) {
  const { id } = useParams();
  const { data, isPending, error } = useQuery({ queryKey: ['order', id], queryFn: () => api(`/orders/${id}`), refetchInterval: 30000 });
  const convo = useQuery({
    queryKey: ['order-convo', id],
    queryFn: () => api(`/conversations/for-order/${id}`),
    enabled: routeSide !== 'admin' && Boolean(data),
  });
  const act = useAction(id);
  const [params] = useSearchParams();
  const paymentResult = params.get('payment');
  const [disputing, setDisputing] = useState(false);
  const [reason, setReason] = useState('');

  if (isPending) return <PageSpinner />;
  if (error) return <EmptyState title="Order not found" />;

  const { order, side, review, brandReview, payment } = data;
  const other = side === 'creator' ? (order.brandProfile?.companyName || 'Brand') : order.creator?.displayName;
  const canDispute = side !== 'admin' && ['in_progress', 'revision_requested'].includes(order.status) && !disputing;

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[13px] text-muted">Order {order.number} · {order.package.title}</p>
          <h1 className="text-3xl font-bold">{side === 'admin' ? `${order.brandProfile?.companyName || 'Brand'} → ${order.creator?.displayName}` : `Order with ${other}`}</h1>
        </div>
        <StatusBadge status={order.status} side={side} />
      </div>
      <Steps status={order.status} />

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          {paymentResult === 'success' && order.status !== 'awaiting_payment' && <Alert kind="success">Payment received. The creator has been asked to accept your order.</Alert>}
          {(paymentResult === 'failed' || paymentResult === 'cancelled') && order.status === 'awaiting_payment' && <Alert kind="warn">The payment {paymentResult === 'cancelled' ? 'was cancelled' : "didn't go through"}. You can try again below.</Alert>}
          {paymentResult === 'checking' && order.status === 'awaiting_payment' && <Alert kind="info">We're confirming your payment with the gateway. This page updates in a moment.</Alert>}
          {side === 'brand' && <BrandActions order={order} act={act} />}
          {side === 'creator' && <CreatorActions order={order} act={act} />}
          {side === 'admin' && <AdminResolve order={order} id={id} />}

          {['declined', 'expired', 'refunded'].includes(order.status) && (
            <Alert kind="info">{statusLabel(order.status)}. {side === 'brand' ? 'Your payment has been returned.' : ''} {order.events.at(-1)?.note || ''}</Alert>
          )}
          {order.status === 'disputed' && side !== 'admin' && <Alert kind="warn">This order is with our team. We'll review the brief, delivery and messages, then decide. You'll get a notification.</Alert>}
          {order.dispute?.resolvedAt && <Alert kind="info"><strong>Dispute decision:</strong> {order.dispute.adminNote}</Alert>}

          {order.deliveries.length > 0 && (
            <Card title="Delivered content">
              {order.deliveries.map((d, i) => (
                <div key={d._id || i} className="flex flex-col gap-3 border-b border-[#EFEFF4] pb-4 last:border-0 last:pb-0">
                  <p className="text-sm text-muted">Delivery {i + 1} · {formatDateTime(d.at)}</p>
                  <p className="whitespace-pre-wrap text-ink-2">{d.note}</p>
                  {d.files.length > 0 && <div className="flex flex-wrap gap-3">{d.files.map((f) => <FileLink key={f.url} f={f} />)}</div>}
                </div>
              ))}
            </Card>
          )}

          {order.status === 'completed' && (
            <div className="grid gap-6 md:grid-cols-2">
              <ReviewCard title={side === 'brand' ? 'Your review of the creator' : 'Brand\'s review'} review={review}
                pendingText={side === 'brand' ? 'You haven\'t reviewed this creator yet.' : order.reviewed ? 'The brand has reviewed you. Leave your review to see it now, or it shows in 14 days.' : 'The brand hasn\'t reviewed yet.'} />
              <ReviewCard title={side === 'creator' ? 'Your review of the brand' : 'Creator\'s review'} review={brandReview}
                pendingText={side === 'creator' ? 'You haven\'t reviewed this brand yet.' : order.creatorReviewed ? 'The creator has reviewed you. Leave your review to see it now, or it shows in 14 days.' : 'The creator hasn\'t reviewed yet.'} />
            </div>
          )}

          <Card title="Brief">
            <dl className="flex flex-col gap-3 text-[15px]">
              <div><dt className="text-sm font-semibold text-muted">Promoting</dt><dd>{order.brief.product}</dd></div>
              <div><dt className="text-sm font-semibold text-muted">Requirements</dt><dd className="whitespace-pre-wrap">{order.brief.requirements}</dd></div>
              {order.brief.links?.length > 0 && <div><dt className="text-sm font-semibold text-muted">Links</dt><dd className="flex flex-col">{order.brief.links.map((l) => <a key={l} href={l} target="_blank" rel="noopener noreferrer" className="break-all text-brand underline">{l}</a>)}</dd></div>}
              {order.brief.wantedBy && !order.hirePost && <div><dt className="text-sm font-semibold text-muted">Wanted by</dt><dd>{formatDate(order.brief.wantedBy)}</dd></div>}
              <div><dt className="text-sm font-semibold text-muted">Package</dt><dd>{order.package.title} ({PLATFORM_LABELS[order.package.platform]}): {order.package.deliverables.join(', ')}</dd></div>
            </dl>
          </Card>

          {canDispute && <button type="button" className="self-start text-sm font-semibold text-[#B42318]" onClick={() => setDisputing(true)}>Problem with this order? Open a dispute</button>}
          {disputing && (
            <Card title="Open a dispute">
              <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); act.run('dispute', { reason: reason.trim() }); setDisputing(false); }}>
                <Field label="What went wrong?" id="dreason"><textarea id="dreason" rows={3} required minLength={10} className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
                <div className="flex gap-3"><button type="submit" className="btn bg-[#B42318] text-white">Send to InfluencerHub</button><button type="button" className="btn-ghost" onClick={() => setDisputing(false)}>Cancel</button></div>
              </form>
            </Card>
          )}

          <Card title="History">
            <ol className="flex flex-col gap-2 text-sm">
              {order.events.map((e, i) => (
                <li key={i} className="flex flex-wrap gap-x-3"><span className="w-36 shrink-0 text-muted">{formatDateTime(e.at)}</span><span><strong>{statusLabel(e.status, side)}</strong>{e.note ? `: ${e.note}` : ''}</span></li>
              ))}
            </ol>
          </Card>
        </div>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          {side !== 'admin' && (
            <section className="card flex flex-col gap-3 p-5" aria-labelledby="chat-h">
              <div className="flex items-center justify-between"><h2 id="chat-h" className="text-lg font-bold">Messages</h2>
                {convo.data && <Link to={`/${side}/messages/${convo.data.conversation._id}`} className="text-sm font-semibold text-brand">Open</Link>}</div>
              {convo.data ? <ChatPanel conversationId={convo.data.conversation._id} /> : <Spinner />}
            </section>
          )}
          <section className="card flex flex-col gap-2 p-5 text-sm">
            {side !== 'creator' && <div className="flex justify-between"><span className="text-muted">Paid {['completed', 'refunded', 'declined', 'expired'].includes(order.status) ? '' : '(held)'}</span><strong>{formatBDT(order.total)}</strong></div>}
            {side === 'admin' && <div className="flex justify-between"><span className="text-muted">Fees</span><strong>{formatBDT(order.brandFee + order.creatorFee)}</strong></div>}
            {side !== 'brand' && <div className="flex justify-between"><span className="text-muted">Creator earns</span><strong>{formatBDT(order.creatorPayout)}</strong></div>}
            {order.dueAt && <div className="flex justify-between"><span className="text-muted">Deadline</span><strong>{formatDate(order.dueAt)}</strong></div>}
            {payment && <div className="flex justify-between"><span className="text-muted">Payment</span><span>{payment.status}{payment.transactionId ? ` · ${payment.transactionId}` : ''}</span></div>}
            <div className="flex justify-between"><span className="text-muted">Placed</span><span>{formatDate(order.createdAt)}</span></div>
          </section>
        </aside>
      </div>
    </div>
  );
}
