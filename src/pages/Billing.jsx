import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { formatBDT } from '../lib/format';
import { formatDate } from '../lib/orders';
import { Alert, PageSpinner, Spinner } from '../components/ui';
import { limitText } from './Pricing';

const KIND = { order: 'Order', hirepost: 'Hire post deposit', subscription: 'Plan' };
const PAY_STATUS = { paid: 'Paid', failed: 'Failed', refund_pending: 'Refund on its way', refunded: 'Refunded' };

/** Plan and billing for brands and creators. */
export default function Billing({ role }) {
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const [error, setError] = useState(null);
  const { data, isPending } = useQuery({ queryKey: ['plan-me'], queryFn: () => api('/plans/me') });
  const buy = useMutation({
    mutationFn: (planKey) => api('/plans/subscribe', { method: 'POST', body: { planKey } }),
    onSuccess: ({ redirectUrl }) => window.location.assign(redirectUrl),
    onError: (err) => setError(err.message),
  });
  const paid = params.get('payment');
  useEffect(() => {
    if (paid === 'success') qc.invalidateQueries({ queryKey: ['me'] });
  }, [paid, qc]);
  if (isPending) return <PageSpinner />;

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Plan and billing</h1>
      {paid === 'success' && <Alert kind="success">Payment received. Your plan is active.</Alert>}
      {paid === 'failed' && <Alert>The payment didn't go through. Please try again.</Alert>}
      {error && <Alert>{error}</Alert>}
      {role === 'creator' ? <CreatorPlan data={data} buy={buy} /> : <BrandPlan data={data} buy={buy} />}

      <section className="card p-6" aria-labelledby="payments">
        <h2 id="payments" className="mb-3 text-lg font-bold">Payments</h2>
        {data.payments.length === 0 ? <p className="text-muted">No payments yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead><tr className="text-left text-muted">
                <th scope="col" className="border-b border-[#EFEFF4] px-2 py-2.5 font-semibold">Date</th>
                <th scope="col" className="border-b border-[#EFEFF4] px-2 py-2.5 font-semibold">What</th>
                <th scope="col" className="border-b border-[#EFEFF4] px-2 py-2.5 text-right font-semibold">Amount</th>
                <th scope="col" className="border-b border-[#EFEFF4] px-2 py-2.5 font-semibold">Status</th>
              </tr></thead>
              <tbody>
                {data.payments.map((p) => (
                  <tr key={p._id}>
                    <td className="border-b border-[#EFEFF4] px-2 py-3">{formatDate(p.paidAt || p.createdAt)}</td>
                    <td className="border-b border-[#EFEFF4] px-2 py-3">{KIND[p.kind || 'order']} · {p.hirePost?.title || p.subscription?.planName || p.order?.package?.title || ''}</td>
                    <td className="border-b border-[#EFEFF4] px-2 py-3 text-right">{formatBDT(p.amount)}{p.refundedAmount > 0 && <span className="block text-xs text-muted">{formatBDT(p.refundedAmount)} refunded</span>}</td>
                    <td className="border-b border-[#EFEFF4] px-2 py-3 font-semibold">{PAY_STATUS[p.status] || p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Meter({ label, value, max, text, color = '#5B3DF5', note }) {
  const pct = max === -1 ? 0 : Math.min(100, Math.round((value / Math.max(1, max)) * 100));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between text-sm"><span className="font-semibold">{label}</span><span>{text}</span></div>
      <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-2.5 overflow-hidden rounded-full bg-[#EFEFF4]">
        <div className="h-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      {note && <span className="text-[13px] text-muted">{note}</span>}
    </div>
  );
}

function BrandPlan({ data, buy }) {
  const { plan, usage, until } = data;
  const seeing = plan.visibleCreators === -1 ? usage.totalCreators : Math.min(plan.visibleCreators, usage.totalCreators);
  return (
    <>
      <section className="card flex flex-col gap-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><span className="text-[13px] text-muted">Current plan</span><h2 className="text-2xl font-bold">{plan.name}</h2>
            {until && <span className="text-sm text-muted">Paid until {formatDate(until)}. Renew any time to add another month.</span>}</div>
          <Link to="/pricing" className="btn-outline">Compare plans</Link>
        </div>
        <Meter label="Creators you can see" value={seeing} max={usage.totalCreators} text={plan.visibleCreators === -1 ? `All ${usage.totalCreators}` : `${seeing} of ${usage.totalCreators}`} color="#FFB547" note="Creators who apply to your hire posts are always visible." />
        <Meter label="Open hire posts" value={usage.openPosts} max={plan.openPosts} text={plan.openPosts === -1 ? `${usage.openPosts}, no limit` : `${usage.openPosts} of ${plan.openPosts}`} />
      </section>
      <section aria-labelledby="choose" className="flex flex-col gap-3">
        <h2 id="choose" className="text-lg font-bold">Choose a plan</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
          {data.brandPlans.filter((p) => p.price > 0).map((p) => (
            <div key={p.key} className={`card flex flex-col gap-2 p-5 ${p.key === plan.key ? 'border-2 border-brand' : ''}`}>
              <strong className="text-lg">{p.name}</strong>
              <span><span className="font-display text-2xl font-bold">{formatBDT(p.price)}</span><span className="text-muted"> / {data.days} days</span></span>
              <span className="text-sm text-muted">{p.visibleCreators === -1 ? 'Every creator' : `${p.visibleCreators} creators`} · {limitText(p.openPosts, 'open post', 'open posts')}</span>
              <button type="button" className={p.key === plan.key ? 'btn-outline mt-2' : 'btn-primary mt-2'} disabled={buy.isPending} onClick={() => buy.mutate(p.key)}>
                {buy.isPending && buy.variables === p.key ? <Spinner /> : p.key === plan.key ? 'Renew' : `Switch to ${p.name}`}
              </button>
            </div>
          ))}
        </div>
        <p className="text-[13px] text-muted">Switching starts the new plan today for {data.days} days. Paying again for your current plan adds {data.days} days.</p>
      </section>
    </>
  );
}

function CreatorPlan({ data, buy }) {
  const daysLeft = data.until ? Math.ceil((new Date(data.until) - Date.now()) / 86400000) : 0;
  return (
    <section className="card flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[13px] text-muted">Creator plan</span>
          <h2 className="text-2xl font-bold">{!data.active ? 'Ended' : data.payments?.some((p) => p.kind === 'subscription' && p.status === 'paid') ? 'Active' : 'Free trial'}</h2>
          <span className="text-sm text-muted">{data.active ? `Until ${formatDate(data.until)} (${daysLeft} day${daysLeft === 1 ? '' : 's'} left)` : 'Your profile is hidden from brands and you can\'t apply to hire posts.'}</span>
        </div>
        <button type="button" className="btn-primary min-h-12" disabled={buy.isPending} onClick={() => buy.mutate('creator')}>
          {buy.isPending ? <Spinner /> : `${data.active ? 'Add' : 'Pay for'} ${data.days} days, ${formatBDT(data.creatorPlan.price)}`}
        </button>
      </div>
      {!data.active && <Alert kind="warn">Renew to appear in Browse again and apply to hire posts. Orders already running carry on.</Alert>}
      <p className="text-sm text-muted">Your plan keeps your profile listed, lets you sell packages and apply to every hire post. We'll remind you 3 days before it ends.</p>
    </section>
  );
}
