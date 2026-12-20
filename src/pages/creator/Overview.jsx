import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Alert, AllClear, BusyLabel, CardFooterLink, ErrorState, PageHeader, PageSkeleton, Skeleton } from '../../components/ui';
import { Icon } from '../../components/icons';
import MoneyPanel from '../../components/MoneyPanel';
import { formatBDT } from '../../lib/format';
import { timeLeft } from '../../lib/orders';
import { NEEDS_YOU, countOf, only, useOrdersWith } from '../../lib/needs';

// What each waiting order asks of the creator, in the words its order page uses.
const NEXT_STEP = { pending_acceptance: 'New order request', revision_requested: 'Deliver the revision' };
import { useCreatorData, useRefreshCreator } from './useCreatorData';
import { useAuth } from '../../auth/AuthProvider';
import { formatDate } from '../../lib/orders';

const STATUS = {
  draft: { kind: 'info', text: 'Your profile is a draft. Finish the steps below and submit it for review.' },
  pending: { kind: 'warn', text: 'Submitted. Our team is reviewing your profile, usually within 2 working days.' },
  approved: { kind: 'success', text: 'Your profile is live. Brands can find and hire you.' },
  rejected: { kind: 'error', text: 'Your profile needs changes before it can go live.' },
};

export default function CreatorOverview() {
  const { data, isPending, isError, refetch } = useCreatorData();
  const { plan } = useAuth();
  const live = data?.profile.status === 'approved';
  const wallet = useQuery({ queryKey: ['wallet'], queryFn: () => api('/wallet'), enabled: live });
  const needsQ = useOrdersWith('creator', NEEDS_YOU.creator, { enabled: live });
  const refresh = useRefreshCreator();
  const [error, setError] = useState(null);
  const submit = useMutation({
    mutationFn: () => api('/creator/submit', { method: 'POST' }),
    onSuccess: () => { setError(null); refresh(); },
    onError: (err) => setError(err.message),
  });

  if (isPending) return <PageSkeleton shape="dashboard" />;
  if (isError && !data) return <ErrorState title="Could not load your profile" onRetry={refetch} />;
  const { profile: p, portfolio, packages } = data;
  const steps = [
    { done: Boolean(p.displayName && p.bio && p.niches?.length), label: 'Fill in your profile: name, bio and categories', to: '/creator/profile' },
    { done: p.socials?.length > 0, label: 'Add your social accounts and follower counts', to: '/creator/profile#socials' },
    { done: portfolio.length > 0, label: 'Upload sample videos to your portfolio', to: '/creator/portfolio' },
    { done: packages.some((x) => x.active), label: 'Create at least one package with a price', to: '/creator/packages' },
    { done: Boolean(p.payout?.method), label: 'Add payout details (bKash, Nagad or bank)', to: '/creator/payout' },
  ];
  const ready = steps.every((s) => s.done);
  const doneCount = steps.filter((s) => s.done).length;
  const status = STATUS[p.status] || STATUS.draft;
  // A loaded amount is a number, so it counts up; otherwise the text says why there's no number.
  const money = (v) => (wallet.isError ? { value: 'Not available' } : v == null ? { value: '…' } : { amount: v });
  const needs = countOf(needsQ.data);
  const needItems = needsQ.data ? only(needsQ.data.items, NEEDS_YOU.creator) : [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Welcome${p.displayName ? `, ${p.displayName}` : ''}`}
        actions={p.slug && <Link to={`/c/${p.slug}`} className="btn-outline">View public profile<Icon name="arrowRight" /></Link>} />
      <Alert kind={status.kind}>
        {status.text}
        {p.status === 'rejected' && p.rejectionReason && <><br /><strong>Reason:</strong> {p.rejectionReason}</>}
      </Alert>

      {/* Live creators open on what is waiting on them and the money held for them. */}
      {live && (
        <div className="grid gap-[clamp(1rem,2.5vw,1.5rem)] lg:grid-cols-[minmax(0,1.35fr)_minmax(17rem,1fr)]">
          <section aria-labelledby="needs" className="card flex min-w-0 flex-col p-[clamp(1.125rem,3vw,1.75rem)]">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="needs" className="text-h2 font-bold">Needs you</h2>
              {needs.count > 0 && <span className="font-display text-h2 font-extrabold text-brand-fg tabular-nums">{needs.label}</span>}
            </div>
            {needsQ.isPending ? (
              <div className="mt-4 flex flex-col gap-2" role="status"><span className="sr-only">Loading</span><Skeleton className="h-14" /><Skeleton className="h-14" /></div>
            ) : needsQ.isError && !needsQ.data ? (
              <p className="mt-4 text-sm text-danger-fg" role="alert">Could not load your orders. <button type="button" className="font-semibold underline" onClick={() => needsQ.refetch()}>Try again</button></p>
            ) : needItems.length === 0 ? (
              <AllClear>Nothing needs you right now.</AllClear>
            ) : (
              <ul className="stagger mt-3 flex flex-col divide-y divide-line">
                {needItems.slice(0, 4).map((o) => (
                  <li key={o._id}>
                    <Link to={`/creator/orders/${o._id}`} className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-surface-2">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold break-words">{NEXT_STEP[o.status]}</span>
                        <span className="block truncate text-sm text-muted">{o.brandProfile?.companyName || 'Brand'} · {o.package.title}{o.status === 'pending_acceptance' && o.acceptBy ? ` · respond within ${timeLeft(o.acceptBy)}` : ''}</span>
                      </span>
                      <span className="font-display font-bold tabular-nums">{formatBDT(o.creatorPayout)}</span>
                      <Icon name="chevronRight" className="h-5 w-5 text-muted transition motion-safe:group-hover:translate-x-0.5 group-hover:text-ink" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {needsQ.data && <CardFooterLink to="/creator/orders">{needItems.length > 4 ? `See all ${needs.label} that need you` : 'All orders'}</CardFooterLink>}
          </section>
          <MoneyPanel title="Held for you" lead={{ ...money(wallet.data?.balance.inEscrow), hint: 'Accepted orders, not approved yet. You are paid when the brand approves.' }}
            rows={[
              { label: 'Available to withdraw', hint: 'Ready for a payout', ...money(wallet.data?.balance.available), to: '/creator/earnings' },
              { label: 'Paid out', hint: 'Sent to you so far', ...money(wallet.data?.balance.paidOut), to: '/creator/earnings' },
            ]}
            footer={<CardFooterLink dark to="/creator/earnings">Earnings and payouts</CardFooterLink>} />
        </div>
      )}

      {/* Hire posts to apply to, and the monthly plan that keeps the profile listed. */}
      {live && (
        <div className="grid gap-[clamp(1rem,2.5vw,1.5rem)] sm:grid-cols-2">
          <section aria-labelledby="work" className="card card-hover flex min-w-0 flex-col items-start gap-3 p-[clamp(1.125rem,3vw,1.5rem)]">
            <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand-fg"><Icon name="briefcase" className="h-6 w-6" /></span>
            <h2 id="work" className="text-h3 font-bold">Find work</h2>
            <p className="text-muted">Brands post hires with a fixed budget, already paid in. Apply to the ones you like.</p>
            <Link to="/creator/work" className="btn-primary mt-auto">See hire posts</Link>
          </section>
          <section aria-labelledby="plan" className="card card-hover flex min-w-0 flex-col items-start gap-3 p-[clamp(1.125rem,3vw,1.5rem)]">
            <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand-fg"><Icon name="receipt" className="h-6 w-6" /></span>
            <h2 id="plan" className="text-h3 font-bold">Your plan</h2>
            <p className="text-muted">{plan?.active
              ? `Active until ${formatDate(plan.until)}. Your profile is listed and you can apply to hire posts.`
              : 'Your plan has ended. Brands can’t find you and you can’t apply to hire posts until you renew.'}</p>
            <Link to="/creator/billing" className={`${plan?.active ? 'btn-outline' : 'btn-primary'} mt-auto`}>{plan?.active ? 'Plan and billing' : 'Renew plan'}</Link>
          </section>
        </div>
      )}

      {(p.status === 'draft' || p.status === 'rejected') && (
        <section className="card flex flex-col gap-4 p-[clamp(1.125rem,3vw,1.5rem)]" aria-labelledby="steps">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="steps" className="text-h3 font-bold">Get your profile live</h2>
              <p className="mt-1 text-sm text-muted">{doneCount} of {steps.length} done</p>
            </div>
            <div className="h-2 w-full min-w-[8rem] flex-[0_1_12rem] overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-label="Profile setup" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={steps.length}>
              <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
            </div>
          </div>
          <ol className="flex flex-col gap-2">
            {steps.map((s) => (
              <li key={s.label}>
                <Link to={s.to} className="group flex min-h-14 items-center gap-3 rounded-xl border border-line px-4 py-2 transition hover:border-line-strong hover:bg-surface-2">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.done ? 'bg-success text-on-brand' : 'border-2 border-line-strong'}`} aria-hidden="true">
                    {s.done && <Icon name="check" className="h-4 w-4 animate-pop" />}
                  </span>
                  <span className={`min-w-0 flex-1 ${s.done ? 'text-muted line-through decoration-line-strong' : 'font-medium'}`}>{s.label}</span>
                  <span className="sr-only">{s.done ? '(done)' : '(to do)'}</span>
                  <Icon name="chevronRight" className="h-5 w-5 text-muted transition motion-safe:group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ol>
          {error && <Alert>{error}</Alert>}
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn-primary" disabled={!ready || submit.isPending} onClick={() => submit.mutate()}>
              <BusyLabel busy={submit.isPending} busyText="Submitting…">Submit for review</BusyLabel>
            </button>
            {!ready && <span className="text-sm text-muted">Finish every step to submit.</span>}
          </div>
        </section>
      )}

    </div>
  );
}
