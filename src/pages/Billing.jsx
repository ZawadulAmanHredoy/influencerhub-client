import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { formatBDT, limitText } from '../lib/format';
import { formatDate } from '../lib/orders';
import { Alert, Badge, BusyLabel, ErrorState, PageHeader, PageSkeleton } from '../components/ui';
import { Icon } from '../components/icons';

const KIND = { order: 'Order', hirepost: 'Hire post deposit', subscription: 'Plan' };
const PAY_STATUS = {
  paid: { label: 'Paid', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  refund_pending: { label: 'Refund on its way', tone: 'warning' },
  refunded: { label: 'Refunded', tone: 'neutral' },
};

/** Plan and billing for brands and creators: the current plan, what it allows, buying or renewing, and past payments. */
export default function Billing({ role }) {
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const [error, setError] = useState(null);
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['plan-me'], queryFn: () => api('/plans/me') });
  const buy = useMutation({
    mutationFn: (planKey) => api('/plans/subscribe', { method: 'POST', body: { planKey } }),
    onSuccess: ({ redirectUrl }) => window.location.assign(redirectUrl),
    onError: (err) => setError(err.message),
  });
  // Where the payment page sends people back: ?payment=success or failed.
  const paid = params.get('payment');
  useEffect(() => {
    if (paid === 'success') qc.invalidateQueries({ queryKey: ['me'] });
  }, [paid, qc]);

  if (isPending) return <PageSkeleton shape="dashboard" />;
  if (isError || !data) return <ErrorState title="Could not load your plan" onRetry={refetch} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Plan and billing" description={role === 'creator' ? 'Your plan keeps your profile listed and lets you apply to hire posts.' : 'Your plan sets how many creators you see and how many hire posts you can keep open.'}
        actions={<Link to="/pricing" className="btn-outline">Compare plans<Icon name="arrowRight" /></Link>} />
      {paid === 'success' && <Alert kind="success">Payment received. Your plan is active.</Alert>}
      {paid === 'failed' && <Alert>The payment didn’t go through. Please try again.</Alert>}
      {error && <Alert>{error}</Alert>}
      {role === 'creator' ? <CreatorPlan data={data} buy={buy} /> : <BrandPlan data={data} buy={buy} />}
      <Payments payments={data.payments || []} />
    </div>
  );
}

function Payments({ payments }) {
  return (
    <section aria-labelledby="payments" className="flex flex-col">
      <div className="border-b border-line pb-3"><h2 id="payments" className="text-h3 font-bold">Payments</h2></div>
      {payments.length === 0 ? <p className="py-6 text-muted">No payments yet. Plan payments, hire post deposits and orders show up here.</p> : (
        <ul className="flex flex-col divide-y divide-line">
          {payments.map((p) => {
            const st = PAY_STATUS[p.status] || { label: p.status, tone: 'neutral' };
            return (
              <li key={p._id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-3">
                <span className="min-w-0 flex-[1_1_14rem]">
                  <strong className="block break-words">{KIND[p.kind || 'order']}{(p.hirePost?.title || p.subscription?.planName || p.order?.package?.title) ? `: ${p.hirePost?.title || p.subscription?.planName || p.order?.package?.title}` : ''}</strong>
                  <span className="block text-sm text-muted">{formatDate(p.paidAt || p.createdAt)}</span>
                </span>
                <span className="flex items-center gap-4">
                  <span className="text-right">
                    <span className="block font-display font-bold tabular-nums">{formatBDT(p.amount)}</span>
                    {p.refundedAmount > 0 && <span className="block text-xs text-muted">{formatBDT(p.refundedAmount)} refunded</span>}
                  </span>
                  <Badge tone={st.tone}>{st.label}</Badge>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** A labelled bar: how much of a plan's limit is used. An unlimited limit shows a full, calm bar. */
function Meter({ label, value, max, text, note }) {
  const pct = max === -1 ? 100 : Math.min(100, Math.round((value / Math.max(1, max)) * 100));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap justify-between gap-x-3 text-sm"><span className="font-semibold text-sidebar-text">{label}</span><span className="font-semibold tabular-nums">{text}</span></div>
      <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-2.5 overflow-hidden rounded-full bg-white/15">
        <div className="h-full rounded-full bg-white transition-[width] duration-700 ease-out-expo" style={{ width: `${pct}%` }} />
      </div>
      {note && <span className="text-xs text-sidebar-muted">{note}</span>}
    </div>
  );
}

function BrandPlan({ data, buy }) {
  const { plan, usage = { openPosts: 0, totalCreators: 0 }, until } = data;
  if (!plan) return null;
  const seeing = plan.visibleCreators === -1 ? usage.totalCreators : Math.min(plan.visibleCreators, usage.totalCreators);
  const paidPlans = (data.brandPlans || []).filter((p) => p.price > 0);
  return (
    <>
      <section aria-labelledby="current" className="on-dark flex flex-col gap-5 rounded-2xl bg-sidebar p-[clamp(1.25rem,3vw,1.75rem)] text-white">
        <div>
          <p className="text-sm text-sidebar-text">Current plan</p>
          <h2 id="current" className="font-display text-[clamp(1.75rem,1.4rem+1.4vw,2.25rem)] font-extrabold tracking-[-0.02em]">{plan.name}</h2>
          <p className="mt-1 text-sm text-sidebar-text">{until ? `Paid until ${formatDate(until)}. Renew any time to add another ${data.days} days.` : 'The free plan never ends. Upgrade to see more creators and run more hire posts.'}</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Meter label="Creators you can see" value={seeing} max={usage.totalCreators} text={plan.visibleCreators === -1 ? `All ${usage.totalCreators}` : `${seeing} of ${usage.totalCreators}`} note="Creators who apply to your hire posts are always visible." />
          <Meter label="Open hire posts" value={usage.openPosts} max={plan.openPosts} text={plan.openPosts === -1 ? `${usage.openPosts}, no limit` : `${usage.openPosts} of ${plan.openPosts}`} />
        </div>
      </section>
      <section aria-labelledby="choose" className="flex flex-col gap-3">
        <h2 id="choose" className="text-h3 font-bold">Choose a plan</h2>
        {paidPlans.length === 0 ? <p className="text-muted">Paid plans are being set up. Check back soon.</p> : (
          <div className="stagger grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-3">
            {paidPlans.map((p) => {
              const current = p.key === plan.key;
              return (
                <div key={p.key} className={`card card-hover flex flex-col gap-2 p-5 ${current ? 'ring-2 ring-brand' : ''}`}>
                  <div className="flex items-center justify-between gap-2"><strong className="text-h3">{p.name}</strong>{current && <Badge tone="success">Current</Badge>}</div>
                  <p><span className="font-display text-h2 font-extrabold tabular-nums">{formatBDT(p.price)}</span><span className="text-muted"> / {data.days} days</span></p>
                  <p className="text-sm text-muted">{p.visibleCreators === -1 ? 'Every creator' : `${p.visibleCreators} creators`} · {limitText(p.openPosts, 'open post', 'open posts')}</p>
                  <button type="button" className={`${current ? 'btn-outline' : 'btn-primary'} mt-auto`} disabled={buy.isPending} onClick={() => buy.mutate(p.key)}>
                    <BusyLabel busy={buy.isPending && buy.variables === p.key} busyText="Opening payment…">{current ? 'Renew' : `Switch to ${p.name}`}</BusyLabel>
                  </button>
                </div>
              );
            })}
          </div>
        )}
        <p className="text-xs text-muted">Switching starts the new plan today for {data.days} days. Paying again for your current plan adds {data.days} days. Plans never renew by themselves.</p>
      </section>
    </>
  );
}

function CreatorPlan({ data, buy }) {
  const daysLeft = data.until ? Math.max(0, Math.ceil((new Date(data.until) - Date.now()) / 86400000)) : 0;
  const everPaid = (data.payments || []).some((p) => p.kind === 'subscription' && p.status === 'paid');
  const state = !data.active ? 'Ended' : everPaid ? 'Active' : 'Free trial';
  return (
    <section aria-labelledby="current" className="on-dark flex flex-col gap-5 rounded-2xl bg-sidebar p-[clamp(1.25rem,3vw,1.75rem)] text-white">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-sidebar-text">Creator plan</p>
          <h2 id="current" className="font-display text-[clamp(1.75rem,1.4rem+1.4vw,2.25rem)] font-extrabold tracking-[-0.02em]">{state}</h2>
          <p className="mt-1 text-sm text-sidebar-text">{data.active ? `Until ${formatDate(data.until)}, ${daysLeft} day${daysLeft === 1 ? '' : 's'} left.` : 'Your profile is hidden from brands and you can’t apply to hire posts.'}</p>
        </div>
        <button type="button" className="btn-primary min-h-12" disabled={buy.isPending} onClick={() => buy.mutate('creator')}>
          <BusyLabel busy={buy.isPending} busyText="Opening payment…">{`${data.active ? 'Add' : 'Pay for'} ${data.days} days, ${formatBDT(data.creatorPlan.price)}`}</BusyLabel>
        </button>
      </div>
      {data.active && (
        <div className="h-2.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-label="Days left" aria-valuenow={daysLeft} aria-valuemin={0} aria-valuemax={data.days}>
          <div className="h-full rounded-full bg-white transition-[width] duration-700 ease-out-expo" style={{ width: `${Math.min(100, (daysLeft / Math.max(1, data.days)) * 100)}%` }} />
        </div>
      )}
      {!data.active && <p className="flex items-start gap-2.5 rounded-xl bg-white/10 px-4 py-3 text-sm"><Icon name="alert" className="mt-px h-5 w-5 shrink-0" />Renew to appear in Browse again and apply to hire posts. Orders already running carry on.</p>}
      <p className="text-sm text-sidebar-text">Your plan keeps your profile listed, lets you sell packages and apply to every hire post. We’ll remind you 3 days before it ends.</p>
    </section>
  );
}
