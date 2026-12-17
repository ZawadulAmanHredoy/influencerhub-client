import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { StatusBadge } from '../../lib/orders';
import { Alert } from '../../components/ui';

export default function BrandHome() {
  const { brandProfile: b, account } = useAuth();
  const incomplete = !b?.companyName;
  const orders = useQuery({ queryKey: ['orders', 'brand', '', 1], queryFn: () => api('/orders') });
  const recent = orders.data?.items.slice(0, 5) || [];
  const needs = recent.filter((o) => o.status === 'delivered' || o.status === 'awaiting_payment');
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Welcome{account?.name ? `, ${account.name.split(' ')[0]}` : ''}</h1>
      {incomplete && <Alert kind="info">Add your company details so creators know who they are working with. <Link to="/brand/profile" className="font-semibold underline">Complete your profile</Link></Alert>}
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-lg font-bold">Find creators</h2>
          <p className="text-muted">Filter by platform, category, price, followers and location.</p>
        </div>
        <Link to="/creators" className="btn-primary">Browse creators</Link>
      </div>
      {needs.length > 0 && <Alert kind="warn">{needs.length} order{needs.length > 1 ? 's need' : ' needs'} your attention.</Alert>}
      {recent.length > 0 && (
        <section className="card flex flex-col gap-2 p-6" aria-labelledby="recent">
          <div className="flex items-center justify-between"><h2 id="recent" className="text-lg font-bold">Recent orders</h2><Link to="/brand/orders" className="text-sm font-semibold text-brand">All orders</Link></div>
          {recent.map((o) => (
            <Link key={o._id} to={`/brand/orders/${o._id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFEFF4] p-4 hover:bg-soft">
              <span><strong>{o.creator?.displayName}</strong> · {o.package.title}<br /><span className="text-sm text-muted">{formatBDT(o.total)}</span></span>
              <StatusBadge status={o.status} side="brand" />
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
