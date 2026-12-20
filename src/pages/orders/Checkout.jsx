import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT, PLATFORM_LABELS } from '../../lib/format';
import { Alert, BusyLabel, EmptyState, ErrorState, Field, PageSkeleton, PlatformIcon, apiErrors } from '../../components/ui';
import { Icon, PayLogos } from '../../components/icons';
import { Avatar } from '../../components/Media';

const DAY = 86400000;
const isoDate = (d) => new Date(d).toISOString().slice(0, 10);

export default function Checkout() {
  const { packageId } = useParams();
  const navigate = useNavigate();
  const { data, isPending, error, refetch } = useQuery({ queryKey: ['quote', packageId], queryFn: () => api(`/orders/quote/${packageId}`) });
  const [brief, setBrief] = useState({ product: '', requirements: '', links: '', wantedBy: '' });
  const [err, setErr] = useState(null);

  const place = useMutation({
    mutationFn: async () => {
      const { order } = await api('/orders', {
        method: 'POST',
        body: {
          packageId,
          brief: {
            product: brief.product.trim(),
            requirements: brief.requirements.trim(),
            links: brief.links.split(/\s+/).map((s) => s.trim()).filter(Boolean),
            ...(brief.wantedBy && { wantedBy: brief.wantedBy }),
          },
        },
      });
      const { redirectUrl } = await api(`/orders/${order._id}/pay`, { method: 'POST' });
      return { order, redirectUrl };
    },
    onSuccess: ({ redirectUrl }) => {
      const url = new URL(redirectUrl, window.location.origin);
      if (url.origin === window.location.origin) navigate(url.pathname);
      else window.location.assign(redirectUrl);
    },
    onError: (e) => setErr(apiErrors(e, ['brief.product', 'brief.requirements', 'brief.links', 'brief.wantedBy'])),
  });

  if (isPending) return <PageSkeleton shape="checkout" page />;
  // A missing package is a 4xx; anything else (offline, timeout, server error) can be retried.
  if (error && !(error.status >= 400 && error.status < 500)) return <div className="page max-w-[36rem] py-16"><ErrorState title="Could not load this package" onRetry={refetch} /></div>;
  if (error) return <div className="page max-w-[36rem] py-16"><EmptyState title="This package is not available" action={<Link to="/creators" className="btn-primary">Browse creators</Link>}>It may have been removed or hidden by the creator.</EmptyState></div>;

  const { package: pkg, creator } = data;
  const set = (k, v) => setBrief((b) => ({ ...b, [k]: v }));
  const minDate = isoDate(Date.now() + pkg.deliveryDays * DAY);
  const maxDate = isoDate(Date.now() + 180 * DAY);
  const fe = (k) => err?.fields?.[`brief.${k}`] || Object.entries(err?.fields || {}).find(([path]) => path.startsWith(`brief.${k}.`))?.[1];

  return (
    <div className="page py-[clamp(1.75rem,4vw,3rem)]">
      <Link to={`/c/${creator.slug}`} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" />Back to {creator.displayName}</Link>
      <h1 className="mt-2 text-h1 font-bold">Checkout</h1>
      <form className="mt-[clamp(1.25rem,3vw,2rem)] grid items-start gap-[clamp(1.25rem,3vw,2rem)] lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)]" onSubmit={(e) => { e.preventDefault(); setErr(null); place.mutate(); }}>
        <section className="card flex min-w-0 flex-col gap-5 p-[clamp(1.25rem,3vw,2rem)]" aria-labelledby="brief">
          <div>
            <h2 id="brief" className="text-h2 font-bold">Your brief</h2>
            <p className="mt-1 text-sm text-muted">Tell the creator what to make. Don't include phone numbers, emails or links. All contact stays on InfluencerHub.</p>
          </div>
          <Field label="What are you promoting?" id="product" hint="Product, service, page or event." error={fe('product')}>
            <input id="product" required minLength={3} maxLength={300} className="input" value={brief.product} onChange={(e) => set('product', e.target.value)} />
          </Field>
          <Field label="Content requirements" id="req" hint="Key messages, must-say lines, do's and don'ts, hashtags, tone." error={fe('requirements')}>
            <textarea id="req" required minLength={10} maxLength={3000} rows={6} className="input" value={brief.requirements} onChange={(e) => set('requirements', e.target.value)} />
          </Field>
          <Field label="Links" optional id="links" hint="Product page or reference videos, separated by spaces." error={fe('links')}>
            <input id="links" className="input" placeholder="https://" value={brief.links} onChange={(e) => set('links', e.target.value)} />
          </Field>
          <Field label="Need it by" optional id="wantedBy" hint={`Earliest ${pkg.deliveryDays} days from today.`} error={fe('wantedBy')}>
            <input id="wantedBy" type="date" min={minDate} max={maxDate} className="input sm:max-w-[16rem]" value={brief.wantedBy} onChange={(e) => set('wantedBy', e.target.value)} />
          </Field>
        </section>

        <aside className="card flex min-w-0 flex-col gap-4 p-[clamp(1.25rem,3vw,1.75rem)] lg:sticky lg:top-24" aria-labelledby="summary">
          <h2 id="summary" className="text-h2 font-bold">Order summary</h2>
          <div className="flex items-center gap-3">
            <Avatar src={creator.avatarUrl} name={creator.displayName} transform="c_fill,w_96,h_96,q_auto,f_auto" className="aspect-square w-12 bg-brand-tint" />
            <div className="min-w-0"><p className="truncate font-semibold">{creator.displayName}</p><p className="flex items-center gap-1.5 text-sm text-muted"><PlatformIcon platform={pkg.platform} decorative />{PLATFORM_LABELS[pkg.platform]}</p></div>
          </div>
          <div className="rounded-xl bg-surface-2 p-4">
            <p className="font-semibold">{pkg.title}</p>
            <ul className="mt-2 flex flex-col gap-1 text-sm text-ink-2">
              {pkg.deliverables.map((d) => <li key={d} className="flex items-start gap-2"><span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />{d}</li>)}
            </ul>
            <p className="mt-3 text-sm text-muted">{pkg.deliveryDays} days · {pkg.revisions} revision{pkg.revisions === 1 ? '' : 's'}</p>
          </div>
          <dl className="flex flex-col gap-2 text-[0.9375rem] tabular-nums">
            <div className="flex justify-between gap-4"><dt className="text-muted">Package</dt><dd>{formatBDT(data.price)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Service fee ({data.brandFeePct}%)</dt><dd>{formatBDT(data.brandFee)}</dd></div>
            <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-line pt-3 font-display"><dt className="text-h3 font-bold">Total</dt><dd className="text-h2 font-extrabold tracking-[-0.02em]">{formatBDT(data.total)}</dd></div>
          </dl>
          {err && <Alert>{err.message}</Alert>}
          <button type="submit" className="btn-primary min-h-12 w-full" disabled={place.isPending}>
            <BusyLabel busy={place.isPending} busyText="Placing your order…">{`Pay ${formatBDT(data.total)}`}</BusyLabel>
          </button>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs font-semibold text-muted"><span>Pay with</span><PayLogos className="h-7" label="Ways to pay" /></div>
          {/* The promise that makes paying up front safe, shown where the brand pays. */}
          <ul className="flex flex-col gap-3 text-sm">
            <li className="flex items-start gap-3 font-semibold text-ink"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand"><Icon name="lock" /></span><span className="pt-1">Your money is held until you approve the content.</span></li>
            <li className="flex items-start gap-3 text-ink-2"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted"><Icon name="returned" /></span><span className="pt-1">Full refund if the creator declines or doesn't respond in time.</span></li>
          </ul>
        </aside>
      </form>
    </div>
  );
}
