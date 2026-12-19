import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { cld, formatBDT, PLATFORM_LABELS } from '../../lib/format';
import { Alert, EmptyState, Field, PageSpinner, PlatformIcon, Spinner } from '../../components/ui';

const DAY = 86400000;
const isoDate = (d) => new Date(d).toISOString().slice(0, 10);

export default function Checkout() {
  const { packageId } = useParams();
  const navigate = useNavigate();
  const { data, isPending, error } = useQuery({ queryKey: ['quote', packageId], queryFn: () => api(`/orders/quote/${packageId}`) });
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
    onError: (e) => setErr(e.details?.map((d) => d.message).join('; ') || e.message),
  });

  if (isPending) return <PageSpinner />;
  if (error) return <div className="mx-auto max-w-xl px-6 py-16"><EmptyState title="This package is not available" action={<Link to="/creators" className="btn-primary">Browse creators</Link>} /></div>;

  const { package: pkg, creator } = data;
  const set = (k, v) => setBrief((b) => ({ ...b, [k]: v }));
  const minDate = isoDate(Date.now() + pkg.deliveryDays * DAY);
  const maxDate = isoDate(Date.now() + 180 * DAY);

  return (
    <div className="mx-auto max-w-[1100px] px-6 py-10">
      <Link to={`/c/${creator.slug}`} className="text-sm font-semibold text-brand">← Back to {creator.displayName}</Link>
      <h1 className="mt-3 text-3xl font-bold">Checkout</h1>
      <form className="mt-6 flex flex-wrap items-start gap-8" onSubmit={(e) => { e.preventDefault(); setErr(null); place.mutate(); }}>
        <section className="card flex min-w-0 flex-[999_1_520px] flex-col gap-5 p-6" aria-labelledby="brief">
          <div>
            <h2 id="brief" className="text-xl font-bold">Your brief</h2>
            <p className="text-sm text-muted">Tell the creator what to make. Don't include phone numbers, emails or links. All contact stays on InfluencerHub.</p>
          </div>
          <Field label="What are you promoting?" id="product" hint="Product, service, page or event.">
            <input id="product" required minLength={3} maxLength={300} className="input" value={brief.product} onChange={(e) => set('product', e.target.value)} />
          </Field>
          <Field label="Content requirements" id="req" hint="Key messages, must-say lines, do's and don'ts, hashtags, tone.">
            <textarea id="req" required minLength={10} maxLength={3000} rows={6} className="input" value={brief.requirements} onChange={(e) => set('requirements', e.target.value)} />
          </Field>
          <Field label="Links (optional)" id="links" hint="Product page or reference videos, separated by spaces.">
            <input id="links" className="input" placeholder="https://" value={brief.links} onChange={(e) => set('links', e.target.value)} />
          </Field>
          <Field label="Need it by (optional)" id="wantedBy" hint={`Earliest ${pkg.deliveryDays} days from today.`}>
            <input id="wantedBy" type="date" min={minDate} max={maxDate} className="input" value={brief.wantedBy} onChange={(e) => set('wantedBy', e.target.value)} />
          </Field>
        </section>

        <aside className="card flex min-w-0 flex-[1_1_320px] flex-col gap-4 p-6 lg:sticky lg:top-6" aria-labelledby="summary">
          <h2 id="summary" className="text-xl font-bold">Order summary</h2>
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 overflow-hidden rounded-full bg-brand-tint">{creator.avatarUrl && <img src={cld(creator.avatarUrl, 'c_fill,w_96,h_96')} alt="" className="h-full w-full object-cover" />}</div>
            <div><p className="font-semibold">{creator.displayName}</p><p className="flex items-center gap-1 text-sm text-muted"><PlatformIcon platform={pkg.platform} />{PLATFORM_LABELS[pkg.platform]}</p></div>
          </div>
          <div>
            <p className="font-bold">{pkg.title}</p>
            <ul className="mt-1 list-disc pl-5 text-sm text-ink-2">{pkg.deliverables.map((d) => <li key={d}>{d}</li>)}</ul>
            <p className="mt-2 text-sm text-muted">{pkg.deliveryDays} days · {pkg.revisions} revision{pkg.revisions === 1 ? '' : 's'}</p>
          </div>
          <dl className="flex flex-col gap-2 border-t border-line pt-4 text-[15px]">
            <div className="flex justify-between"><dt className="text-muted">Package</dt><dd>{formatBDT(data.price)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Service fee ({data.brandFeePct}%)</dt><dd>{formatBDT(data.brandFee)}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>Total</dt><dd>{formatBDT(data.total)}</dd></div>
          </dl>
          {err && <Alert>{err}</Alert>}
          <button type="submit" className="btn-primary min-h-12 w-full" disabled={place.isPending}>{place.isPending ? <Spinner /> : `Pay ${formatBDT(data.total)}`}</button>
          <ul className="flex flex-col gap-1.5 text-sm text-ink-2">
            <li>Your money is held until you approve the content.</li>
            <li>Full refund if the creator declines or doesn't respond in time.</li>
          </ul>
        </aside>
      </form>
    </div>
  );
}
