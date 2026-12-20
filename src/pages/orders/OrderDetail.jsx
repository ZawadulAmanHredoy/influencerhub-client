import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { uploadMedia } from '../../lib/upload';
import { formatBDT, PLATFORM_LABELS } from '../../lib/format';
import { safeUrl } from '../../lib/media';
import { STEPS, StatusBadge, formatDate, formatDateTime, stepIndex, statusLabel, timeLeft } from '../../lib/orders';
import { Alert, BusyLabel, ConfirmDialog, EmptyState, ErrorState, Field, PageSkeleton, PlatformIcon, Spinner } from '../../components/ui';
import ChatPanel from '../../components/ChatPanel';
import MoneyTrail from '../../components/MoneyTrail';
import { AttachmentList } from '../../components/Media';
import LongText from '../../components/LongText';
import { Icon, Stars as StarRating } from '../../components/icons';
import { useDropZone } from '../../components/motion';

function useAction(id) {
  const qc = useQueryClient();
  const [error, setError] = useState(null);
  const [lastPath, setLastPath] = useState(null);
  const m = useMutation({
    mutationFn: ({ path, body }) => { setLastPath(path); return api(`/orders/${id}/${path}`, { method: 'POST', body }); },
    onSuccess: () => { setError(null); qc.invalidateQueries({ queryKey: ['order', id] }); qc.invalidateQueries({ queryKey: ['orders'] }); qc.invalidateQueries({ queryKey: ['wallet'] }); },
    onError: (e) => setError(e.details?.map((d) => d.message).join('; ') || e.message),
  });
  return {
    run: (path, body, onDone) => m.mutate({ path, body }, { onSuccess: onDone }),
    busy: m.isPending,
    error,
    // The error from one action only, so a failure shows next to the form that caused it.
    errorOf: (path) => (lastPath === path ? error : null),
  };
}

const PAYMENT_LABEL = { paid: 'Paid', pending: 'Pending', failed: 'Failed', refunded: 'Refunded', cancelled: 'Cancelled' };
const paymentLabel = (s) => PAYMENT_LABEL[s] || (s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ') : '');

/**
 * A section of the order page. tone "action" is the one next step the order is waiting on from this viewer:
 * it gets the purple frame, and everything else is an open section under a hairline, so the step stands out.
 */
function Card({ title, children, tone }) {
  const tones = {
    default: 'border-t border-line pt-5',
    action: 'rounded-2xl border-2 border-brand bg-brand-soft p-[clamp(1.125rem,3vw,1.5rem)]',
    green: 'rounded-2xl border border-success-fg/25 bg-success-soft p-[clamp(1.125rem,3vw,1.5rem)]',
  };
  return (
    <section className={`flex min-w-0 flex-col gap-4 ${tones[tone || 'default']}`}>
      {title && <h2 className={tone === 'action' ? 'text-h2 font-bold' : 'text-h3 font-bold'}>{title}</h2>}
      {children}
    </section>
  );
}

/** The work's progress, as a quiet line under the title (the money has its own panel). */
function Steps({ status }) {
  const at = stepIndex(status);
  if (at < 0) return null;
  return (
    <ol aria-label="Order progress" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      {STEPS.map((label, i) => {
        const done = i <= at;
        return (
          <li key={label} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className={`h-px w-5 ${done ? 'bg-ink' : 'bg-line-strong/40'}`} />}
            <span className={`flex items-center gap-1.5 font-semibold ${done ? 'text-ink' : 'text-muted'}`}>
              <span className={`flex h-5 w-5 items-center justify-center rounded-full ${done ? 'bg-ink text-canvas' : 'border border-line-strong'}`}>{done && <Icon name="check" className="h-3 w-3" />}</span>
              {label}<span className="sr-only">{done ? ' (done)' : ' (not yet)'}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function DeliverForm({ order, act }) {
  const [note, setNote] = useState('');
  const [files, setFiles] = useState([]);
  const [progress, setProgress] = useState(null);
  const [upErr, setUpErr] = useState(null);

  const drop = useDropZone(async (dropped) => {
    for (const f of dropped.slice(0, 10 - files.length)) await uploadOne(f); // one at a time, like the picker
  }, progress !== null || files.length >= 10);

  function addFile(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    uploadOne(f);
  }

  async function uploadOne(f) {
    if (!f) return;
    if (f.size > 200 * 1024 * 1024) return setUpErr('Files must be under 200 MB.');
    setUpErr(null);
    setProgress(0);
    try {
      const r = await uploadMedia(f, 'delivery', setProgress);
      // mimeType and size only help the preview here; they're taken off before the delivery is sent.
      setFiles((x) => [...x, { url: r.url, publicId: r.publicId, mediaType: ['video', 'image'].includes(r.resourceType) ? r.resourceType : 'raw', name: f.name, mimeType: f.type, size: f.size }]);
    } catch (err) {
      setUpErr(err.message);
    } finally {
      setProgress(null);
    }
  }

  return (
    <Card tone="action" title={order.status === 'revision_requested' ? 'Deliver the revision' : 'Deliver your work'}>
      {order.status === 'revision_requested' && order.revisionNotes?.length > 0 && (
        <Alert kind="warn"><strong>What the brand wants changed:</strong> {order.revisionNotes[order.revisionNotes.length - 1].note}</Alert>
      )}
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); act.run('deliver', { note: note.trim(), files: files.map(({ url, publicId, mediaType, name }) => ({ url, publicId, mediaType, name })) }); }}>
        <Field label="Note for the brand" id="dnote" hint="Attach at least one file below, or paste the link to the live post here.">
          <textarea id="dnote" rows={4} required minLength={2} maxLength={2000} className="input" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <div {...drop.props} className="dropzone -m-3 rounded-2xl border-2 border-dashed border-transparent p-3">
          <span className="label">Files</span>
          {files.length > 0 && <div className="mb-3"><AttachmentList files={files} label="Files to deliver" onRemove={(i) => setFiles(files.filter((_, j) => j !== i))} /></div>}
          {/* The real input is visually hidden, so its focus ring is drawn on the label around it. */}
          <label className={`btn-outline cursor-pointer has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-accent has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-surface ${progress !== null || files.length >= 10 ? 'pointer-events-none opacity-50' : ''}`}>
            {progress !== null ? <><Spinner className="h-4 w-4" />Uploading {progress}%</> : <><Icon name="upload" className="h-5 w-5" />Add a file</>}
            <input type="file" className="sr-only" onChange={addFile} disabled={progress !== null || files.length >= 10} />
          </label>
          <p className="mt-1.5 text-sm text-muted">{drop.over ? 'Drop to add them.' : 'Up to 10 files, 200 MB each. You can also drag files here.'}</p>
          {upErr && <p className="mt-1.5 text-sm font-medium text-danger-fg" role="alert">{upErr}</p>}
        </div>
        {act.errorOf('deliver') && <Alert>{act.errorOf('deliver')}</Alert>}
        <button type="submit" className="btn-primary self-start" disabled={act.busy || progress !== null}><BusyLabel busy={act.busy} busyText="Sending…">Send delivery</BusyLabel></button>
      </form>
    </Card>
  );
}

function Stars({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onChange(n)}
          className={`group flex h-11 w-11 items-center justify-center rounded-xl border transition ${n <= value ? 'border-brand bg-brand text-on-brand' : 'border-line-strong bg-surface text-line-strong hover:text-brand-fg'}`}>
          <Icon name="star" className="h-5 w-5 transition-transform duration-200 ease-spring motion-safe:group-active:scale-75" />
        </button>
      ))}
    </div>
  );
}

function BrandActions({ order, act }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState(null);
  const [text, setText] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);
  const [confirmApprove, setConfirmApprove] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const left = order.package.revisions - order.revisionsUsed;

  if (order.status === 'awaiting_payment') {
    return (
      <Card title="Finish your payment" tone="action">
        <p className="text-sm text-ink-2">The creator only sees this order after you pay.</p>
        {payError && <Alert>{payError}</Alert>}
        {act.error && <Alert>{act.error}</Alert>}
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-primary" disabled={paying || act.busy} aria-busy={paying} onClick={async () => {
            // One request at a time; the button stays disabled until the payment page opens or the call fails.
            if (paying) return;
            setPaying(true);
            setPayError(null);
            try {
              const { redirectUrl } = await api(`/orders/${order._id}/pay`, { method: 'POST' });
              const url = new URL(redirectUrl, window.location.origin);
              if (url.origin === window.location.origin) navigate(url.pathname); else window.location.assign(redirectUrl);
            } catch (err) {
              setPayError(err.message || 'Could not start the payment. Please try again.');
              setPaying(false);
            }
          }}>{paying ? <><Spinner className="h-4 w-4" />Opening payment…</> : `Pay ${formatBDT(order.total)}`}</button>
          <button type="button" className="btn-ghost" onClick={() => setConfirmCancel(true)} disabled={act.busy || paying}>Cancel order</button>
        </div>
        {/* Cancelling can't be undone, so it asks first instead of firing on one tap next to Pay. */}
        <ConfirmDialog open={confirmCancel} onClose={() => setConfirmCancel(false)} title="Cancel this order?" tone="danger" confirmLabel="Cancel order" cancelLabel="Keep order" busy={act.busy}
          onConfirm={() => act.run('cancel', undefined, () => setConfirmCancel(false))}>
          <p>You haven't paid yet, so nothing is charged. The creator won't see this order.</p>
          {act.errorOf('cancel') && <div className="mt-3"><Alert>{act.errorOf('cancel')}</Alert></div>}
        </ConfirmDialog>
      </Card>
    );
  }
  if (order.status === 'delivered') {
    return (
      <Card title="Review the delivery" tone="action">
        <p className="text-sm text-ink-2">If you don't respond by {formatDate(order.autoApproveAt)}, the order is approved automatically. Revisions used: {order.revisionsUsed} of {order.package.revisions}.</p>
        {mode === 'revision' || mode === 'dispute' ? (
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); act.run(mode, mode === 'revision' ? { note: text.trim() } : { reason: text.trim() }); }}>
            <Field label={mode === 'revision' ? 'What should change?' : 'What went wrong?'} id="why">
              <textarea id="why" rows={3} required minLength={mode === 'revision' ? 5 : 10} className="input" value={text} onChange={(e) => setText(e.target.value)} />
            </Field>
            {act.error && <Alert>{act.error}</Alert>}
            <div className="flex gap-3">
              <button type="submit" className={mode === 'revision' ? 'btn-dark' : 'btn-danger'} disabled={act.busy}><BusyLabel busy={act.busy} busyText="Sending…">{mode === 'revision' ? 'Send revision request' : 'Open dispute'}</BusyLabel></button>
              <button type="button" className="btn-ghost" onClick={() => setMode(null)} disabled={act.busy}>Back</button>
            </div>
          </form>
        ) : (
          <>
            {act.error && <Alert>{act.error}</Alert>}
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn-success" disabled={act.busy} onClick={() => setConfirmApprove(true)}>Approve and pay creator</button>
              <button type="button" className="btn-outline" disabled={left <= 0} onClick={() => { setText(''); setMode('revision'); }}>Request revision{left <= 0 ? ' (none left)' : ''}</button>
              <button type="button" className="btn-danger-ghost" onClick={() => { setText(''); setMode('dispute'); }}>Open a dispute</button>
            </div>
            <ConfirmDialog open={confirmApprove} onClose={() => setConfirmApprove(false)} title="Approve and pay the creator?" tone="success" confirmLabel="Approve and pay" busy={act.busy}
              onConfirm={() => act.run('approve', undefined, () => setConfirmApprove(false))}>
              <p>This releases {formatBDT(order.price)} to the creator. It can't be undone.</p>
              {act.errorOf('approve') && <div className="mt-3"><Alert>{act.errorOf('approve')}</Alert></div>}
            </ConfirmDialog>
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

/** Both sides review each other after an order completes; each review stays hidden until both are in, or 14 days pass. */
function ReviewForm({ act, title, prompt }) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  return (
    <Card title={title} tone="green">
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); act.run('review', { rating, comment: text.trim() || undefined }); }}>
        <span className="text-sm text-ink-2">{prompt}</span>
        <Stars value={rating} onChange={setRating} />
        <label className="sr-only" htmlFor="rv">Comment</label>
        <textarea id="rv" rows={3} maxLength={1000} className="input" placeholder="Share a few words (optional). Don’t include contact details." value={text} onChange={(e) => setText(e.target.value)} />
        <p className="text-xs text-muted">Your review stays hidden until the other side reviews too, or 14 days pass.</p>
        {act.error && <Alert>{act.error}</Alert>}
        <button type="submit" className="btn-dark self-start" disabled={!rating || act.busy}><BusyLabel busy={act.busy} busyText="Posting…">Post review</BusyLabel></button>
      </form>
    </Card>
  );
}

function ReviewCard({ title, review, pendingText }) {
  return (
    <Card title={title}>
      {review ? (
        <>
          <StarRating value={review.rating} className="h-5 w-5" />
          {review.comment && <p className="text-ink-2 break-words">{review.comment}</p>}
          {review.public === false && <p className="text-xs text-muted">Hidden from others until both sides review, or until {formatDate(review.publicAt)}.</p>}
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
      <Card title="New order request" tone="action">
        <p className="text-sm text-ink-2">Respond within {timeLeft(order.acceptBy)}. If you accept, it's due {order.package.deliveryDays} days from now. You earn {formatBDT(order.creatorPayout)}.</p>
        {act.error && <Alert>{act.error}</Alert>}
        {declining ? (
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); act.run('decline', { reason: reason.trim() || undefined }); }}>
            <Field label="Reason (optional, the brand sees this)" id="dr"><input id="dr" maxLength={500} className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
            <div className="flex flex-wrap gap-3"><button type="submit" className="btn-dark" disabled={act.busy}><BusyLabel busy={act.busy} busyText="Declining…">Decline order</BusyLabel></button><button type="button" className="btn-ghost" onClick={() => setDeclining(false)}>Back</button></div>
          </form>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-primary" disabled={act.busy} onClick={() => act.run('accept')}><BusyLabel busy={act.busy} busyText="Accepting…">Accept order</BusyLabel></button>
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
  const [confirm, setConfirm] = useState(null);
  const m = useMutation({
    mutationFn: (resolution) => api(`/admin/orders/${id}/resolve`, { method: 'POST', body: { resolution, note: note.trim() } }),
    onSuccess: () => { setConfirm(null); qc.invalidateQueries({ queryKey: ['order', id] }); },
    onError: (e) => { setConfirm(null); setError(e.message); },
  });
  if (order.status !== 'disputed') return null;
  return (
    <Card title="Resolve dispute" tone="action">
      <p className="text-sm text-ink-2"><strong className="text-ink">Opened by the {order.dispute?.openedBy}:</strong> {order.dispute?.reason}</p>
      <Field label="Decision note (both sides see this)" id="an" hint="At least 3 characters."><textarea id="an" rows={3} className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-success" disabled={m.isPending || note.trim().length < 3} onClick={() => setConfirm('release')}>Pay the creator</button>
        <button type="button" className="btn-outline" disabled={m.isPending || note.trim().length < 3} onClick={() => setConfirm('refund')}>Refund the brand</button>
      </div>
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} busy={m.isPending}
        title={confirm === 'refund' ? 'Refund the brand in full?' : 'Pay the creator?'}
        tone={confirm === 'refund' ? 'danger' : 'success'} confirmLabel={confirm === 'refund' ? 'Refund the brand' : 'Pay the creator'}
        onConfirm={() => m.mutate(confirm)}>
        Both sides see your decision note. This can't be undone.
      </ConfirmDialog>
    </Card>
  );
}

export default function OrderDetail({ side: routeSide }) {
  const { id } = useParams();
  const { data, isPending, error, refetch } = useQuery({ queryKey: ['order', id], queryFn: () => api(`/orders/${id}`), refetchInterval: 30000 });
  const convo = useQuery({
    queryKey: ['order-convo', id],
    queryFn: () => api(`/conversations/for-order/${id}`),
    enabled: routeSide !== 'admin' && Boolean(data),
  });
  const act = useAction(id);
  // Where a payment gateway sends the brand back: ?payment=success, failed, cancelled or checking.
  const [params] = useSearchParams();
  const paymentResult = params.get('payment');
  const [disputing, setDisputing] = useState(false);
  const [reason, setReason] = useState('');

  if (isPending) return <PageSkeleton shape="detail" />;
  if (error && !data) {
    const missing = error.status === 404 || error.status === 403;
    return missing
      ? <EmptyState title="Order not found" action={<Link to={`/${routeSide}/orders`} className="btn-outline">All orders</Link>}>It may have been removed, or it belongs to another account.</EmptyState>
      : <ErrorState title="Could not load this order" onRetry={refetch} />;
  }

  const { order, side, review, brandReview, payment } = data;
  const other = side === 'creator' ? (order.brandProfile?.companyName || 'Brand') : order.creator?.displayName;
  const canDispute = side !== 'admin' && ['in_progress', 'revision_requested'].includes(order.status) && !disputing;
  const row = 'flex items-baseline justify-between gap-4';

  return (
    <div className="flex flex-col gap-[clamp(1.25rem,3vw,2rem)]">
      {/* First viewport: who and what, where the money is, then the one step the order is waiting on. */}
      {/* The header and the body share one column layout, so the right-hand cards line up edge to edge,
          and the money card starts level with the "All orders" link. */}
      <header className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,23rem)]">
        <div className="flex min-w-0 flex-col gap-3">
          <Link to={`/${routeSide}/orders`} className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" />All orders</Link>
          <p className="flex items-center gap-1.5 text-sm text-muted"><PlatformIcon platform={order.package.platform} decorative className="h-4 w-4" />Order {order.number} · {order.package.title}</p>
          <h1 className="font-display text-[clamp(1.875rem,1.4rem+1.6vw,2.75rem)] leading-[1.08] font-extrabold tracking-[-0.03em] break-words">
            {side === 'admin' ? <>{order.brandProfile?.companyName || 'Brand'} <Icon name="arrowRight" className="inline h-[0.7em] w-[0.7em] align-baseline text-muted" label="to" /> {order.creator?.displayName}</> : `Order with ${other}`}
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3"><StatusBadge status={order.status} side={side} /><Steps status={order.status} /></div>
        </div>
        <MoneyTrail order={order} side={side} />
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,23rem)]">
        <div className="flex min-w-0 flex-col gap-6">
          {paymentResult === 'success' && order.status !== 'awaiting_payment' && <Alert kind="success">Payment received. The creator has been asked to accept your order.</Alert>}
          {(paymentResult === 'failed' || paymentResult === 'cancelled') && order.status === 'awaiting_payment' && <Alert kind="warn">The payment {paymentResult === 'cancelled' ? 'was cancelled' : 'didn’t go through'}. You can try again below.</Alert>}
          {paymentResult === 'checking' && order.status === 'awaiting_payment' && <Alert kind="info">We’re confirming your payment with the gateway. This page updates in a moment.</Alert>}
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
                <div key={d._id || i} className="flex flex-col gap-3 border-b border-line pb-4 last:border-0 last:pb-0">
                  <p className="text-sm font-semibold text-muted">Delivery {i + 1} · {formatDateTime(d.at)}</p>
                  <LongText text={d.note} lines={6} className="text-ink-2" />
                  {d.files.length > 0 && <AttachmentList files={d.files} label={`Delivery ${i + 1} files`} />}
                </div>
              ))}
            </Card>
          )}

          {order.status === 'completed' && (
            <div className="grid gap-6 md:grid-cols-2">
              <ReviewCard title={side === 'brand' ? 'Your review of the creator' : 'Brand’s review'} review={review}
                pendingText={side === 'brand' ? 'You haven’t reviewed this creator yet.' : order.reviewed ? 'The brand has reviewed you. Leave your review to see it now, or it shows in 14 days.' : 'The brand hasn’t reviewed yet.'} />
              <ReviewCard title={side === 'creator' ? 'Your review of the brand' : 'Creator’s review'} review={brandReview}
                pendingText={side === 'creator' ? 'You haven’t reviewed this brand yet.' : order.creatorReviewed ? 'The creator has reviewed you. Leave your review to see it now, or it shows in 14 days.' : 'The creator hasn’t reviewed yet.'} />
            </div>
          )}

          <Card title="Brief">
            <dl className="flex flex-col gap-4 text-[0.9375rem]">
              <div><dt className="text-sm font-semibold text-muted">Promoting</dt><dd className="mt-0.5 break-words">{order.brief.product}</dd></div>
              {order.brief.requirements?.trim() && <div><dt className="text-sm font-semibold text-muted">Requirements</dt><dd className="mt-0.5"><LongText text={order.brief.requirements} /></dd></div>}
              {order.brief.links?.length > 0 && <div><dt className="text-sm font-semibold text-muted">Links</dt><dd className="mt-0.5 flex flex-col gap-1">{order.brief.links.map((l) => (safeUrl(l) ? <a key={l} href={safeUrl(l)} target="_blank" rel="noopener noreferrer" className="link break-all">{l}</a> : <span key={l} className="break-all">{l}</span>))}</dd></div>}
              {order.brief.wantedBy && !order.hirePost && <div><dt className="text-sm font-semibold text-muted">Wanted by</dt><dd className="mt-0.5">{formatDate(order.brief.wantedBy)}</dd></div>}
              <div><dt className="text-sm font-semibold text-muted">Package</dt><dd className="mt-0.5">{order.package.title} ({PLATFORM_LABELS[order.package.platform]}): {order.package.deliverables.join(', ')}</dd></div>
            </dl>
          </Card>

          {canDispute && <button type="button" className="btn-danger-ghost self-start" onClick={() => setDisputing(true)}>Problem with this order? Open a dispute</button>}
          {disputing && (
            <Card title="Open a dispute">
              <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); act.run('dispute', { reason: reason.trim() }, () => { setDisputing(false); setReason(''); }); }}>
                <Field label="What went wrong?" id="dreason" hint="At least 10 characters. Our team reads the brief, delivery and messages."><textarea id="dreason" rows={3} required minLength={10} className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
                {act.errorOf('dispute') && <Alert>{act.errorOf('dispute')}</Alert>}
                <div className="flex flex-wrap gap-3"><button type="submit" className="btn-danger" disabled={act.busy}><BusyLabel busy={act.busy} busyText="Sending…">Send to InfluencerHub</BusyLabel></button><button type="button" className="btn-ghost" onClick={() => setDisputing(false)} disabled={act.busy}>Cancel</button></div>
              </form>
            </Card>
          )}

          <Card title="History">
            <ol className="relative flex flex-col gap-4 border-l border-line pl-5 text-sm">
              {order.events.map((e, i) => (
                <li key={i} className="relative">
                  <span aria-hidden="true" className="absolute top-1.5 -left-[1.6875rem] h-2.5 w-2.5 rounded-full border-2 border-surface bg-ink" />
                  <p className="text-xs text-muted">{formatDateTime(e.at)}</p>
                  <p className="mt-0.5 break-words"><strong>{statusLabel(e.status, side)}</strong>{e.note ? `: ${e.note}` : ''}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        {/* Not sticky: with the chat it is taller than a laptop screen, and a sticky column that tall hides its own message box. */}
        <aside className="flex min-w-0 flex-col gap-4 lg:self-start">
          <section className="card flex flex-col gap-2.5 p-5 text-sm tabular-nums" aria-label="Order summary">
            {side !== 'creator' && <div className={row}><span className="text-muted">Paid {['completed', 'refunded', 'declined', 'expired'].includes(order.status) ? '' : '(held)'}</span><strong className="text-base font-bold">{formatBDT(order.total)}</strong></div>}
            {side === 'admin' && <div className={row}><span className="text-muted">Fees</span><strong>{formatBDT(order.brandFee + order.creatorFee)}</strong></div>}
            {side !== 'brand' && <div className={row}><span className="text-muted">Creator earns</span><strong className="text-base font-bold">{formatBDT(order.creatorPayout)}</strong></div>}
            {order.dueAt && <div className={row}><span className="text-muted">Deadline</span><strong>{formatDate(order.dueAt)}</strong></div>}
            {payment && <div className={row}><span className="text-muted">Payment</span><span className="min-w-0 text-right break-all">{paymentLabel(payment.status)}{payment.transactionId ? ` · ${payment.transactionId}` : ''}</span></div>}
            <div className={row}><span className="text-muted">Placed</span><span>{formatDate(order.createdAt)}</span></div>
          </section>
          {side !== 'admin' && (
            <section className="card flex flex-col gap-3 p-5" aria-labelledby="chat-h">
              <div className="flex items-center justify-between gap-3"><h2 id="chat-h" className="text-h3 font-bold">Messages</h2>
                {convo.data && <Link to={`/${side}/messages/${convo.data.conversation._id}`} className="link inline-flex min-h-11 items-center text-sm">Open full chat</Link>}</div>
              {convo.data ? <ChatPanel conversationId={convo.data.conversation._id} /> : convo.isError ? <p className="text-sm text-danger-fg" role="alert">Could not load messages. <button type="button" className="font-semibold underline" onClick={() => convo.refetch()}>Try again</button></p> : <Spinner className="h-5 w-5 text-brand-fg" />}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
