import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Alert, PageSpinner, Spinner } from '../../components/ui';
import { formatBDT } from '../../lib/format';
import { timeLeft } from '../../lib/orders';
import { useCreatorData, useRefreshCreator } from './useCreatorData';
import { useAuth } from '../../auth/AuthProvider';

const STATUS = {
  draft: { kind: 'info', text: 'Your profile is a draft. Finish the steps below and submit it for review.' },
  pending: { kind: 'warn', text: 'Submitted. Our team is reviewing your profile, usually within 2 working days.' },
  approved: { kind: 'success', text: 'Your profile is live. Brands can find and hire you.' },
  rejected: { kind: 'error', text: 'Your profile needs changes before it can go live.' },
};

export default function CreatorOverview() {
  const { data, isPending } = useCreatorData();
  const { plan } = useAuth();
  const live = data?.profile.status === 'approved';
  const wallet = useQuery({ queryKey: ['wallet'], queryFn: () => api('/wallet'), enabled: live });
  const requests = useQuery({ queryKey: ['orders', 'creator', 'pending_acceptance', 1], queryFn: () => api('/orders', { query: { status: 'pending_acceptance' } }), enabled: live });
  const refresh = useRefreshCreator();
  const [error, setError] = useState(null);
  const submit = useMutation({
    mutationFn: () => api('/creator/submit', { method: 'POST' }),
    onSuccess: () => { setError(null); refresh(); },
    onError: (err) => setError(err.message),
  });

  if (isPending) return <PageSpinner />;
  const { profile: p, portfolio, packages } = data;
  const steps = [
    { done: Boolean(p.displayName && p.bio && p.niches?.length), label: 'Fill in your profile: name, bio and categories', to: '/creator/profile' },
    { done: p.socials?.length > 0, label: 'Add your social accounts and follower counts', to: '/creator/profile#socials' },
    { done: portfolio.length > 0, label: 'Upload sample videos to your portfolio', to: '/creator/portfolio' },
    { done: packages.some((x) => x.active), label: 'Create at least one package with a price', to: '/creator/packages' },
    { done: Boolean(p.payout?.method), label: 'Add payout details (bKash, Nagad or bank)', to: '/creator/payout' },
  ];
  const ready = steps.every((s) => s.done);
  const status = STATUS[p.status];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Welcome{p.displayName ? `, ${p.displayName}` : ''}</h1>
      <Alert kind={status.kind}>
        {status.text}
        {p.status === 'rejected' && p.rejectionReason && <><br /><strong>Reason:</strong> {p.rejectionReason}</>}
      </Alert>

      {(p.status === 'draft' || p.status === 'rejected') && (
        <section className="card p-6" aria-labelledby="steps">
          <h2 id="steps" className="text-lg font-bold">Get your profile live</h2>
          <ol className="mt-4 flex flex-col gap-2">
            {steps.map((s) => (
              <li key={s.label}>
                <Link to={s.to} className="flex min-h-12 items-center gap-3 rounded-xl border border-[#EFEFF4] px-4 hover:bg-soft">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.done ? 'bg-ok text-white' : 'border-2 border-[#DADAE3]'}`} aria-hidden="true">{s.done ? '✓' : ''}</span>
                  <span className={s.done ? 'text-muted line-through' : 'font-medium'}>{s.label}</span>
                  <span className="sr-only">{s.done ? '(done)' : '(to do)'}</span>
                </Link>
              </li>
            ))}
          </ol>
          {error && <div className="mt-4"><Alert>{error}</Alert></div>}
          <button type="button" className="btn-primary mt-5" disabled={!ready || submit.isPending} onClick={() => submit.mutate()}>
            {submit.isPending ? <Spinner /> : 'Submit for review'}
          </button>
        </section>
      )}

      {live && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card flex flex-col items-start gap-3 p-6">
            <h2 className="text-lg font-bold">Find work</h2>
            <p className="text-muted">Brands post hires with a fixed budget. Apply to the ones you like.</p>
            <Link to="/creator/work" className="btn-primary mt-auto">See hire posts</Link>
          </div>
          <div className="card flex flex-col items-start gap-3 p-6">
            <h2 className="text-lg font-bold">Your plan</h2>
            <p className="text-muted">{plan?.active
              ? `Active until ${new Date(plan.until).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}. Your profile is listed and you can apply.`
              : 'Your plan has ended. Brands can\'t find you and you can\'t apply to hire posts.'}</p>
            <Link to="/creator/billing" className={`${plan?.active ? 'btn-outline' : 'btn-primary'} mt-auto`}>{plan?.active ? 'Plan and billing' : 'Renew plan'}</Link>
          </div>
        </div>
      )}

      {live && requests.data?.items.length > 0 && (
        <section className="card flex flex-col gap-3 p-6" aria-labelledby="req">
          <h2 id="req" className="text-lg font-bold">New order requests</h2>
          {requests.data.items.map((o) => (
            <Link key={o._id} to={`/creator/orders/${o._id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFEFF4] p-4 hover:bg-soft">
              <span><strong>{o.brandProfile?.companyName || 'Brand'} · {o.package.title}</strong><br /><span className="text-sm text-ink-2">You earn {formatBDT(o.creatorPayout)} · respond within {timeLeft(o.acceptBy)}</span></span>
              <span className="btn-primary">Review</span>
            </Link>
          ))}
        </section>
      )}

      {live && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          {[['In escrow', wallet.data?.balance.inEscrow], ['Available to withdraw', wallet.data?.balance.available], ['Paid out', wallet.data?.balance.paidOut]].map(([l, v]) => (
            <Link key={l} to="/creator/earnings" className="card p-5 hover:bg-soft"><div className="text-sm text-muted">{l}</div><div className="mt-1.5 text-2xl font-bold">{v == null ? '…' : formatBDT(v)}</div></Link>
          ))}
        </div>
      )}
      {p.slug && <Link to={`/c/${p.slug}`} className="font-semibold text-brand">View my public profile →</Link>}
    </div>
  );
}
