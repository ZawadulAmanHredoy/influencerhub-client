import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { StatusBadge } from '../../lib/orders';
import { POST_STATUS, Badge } from '../../lib/hire';
import { Alert } from '../../components/ui';
import CreatorCard from '../../components/CreatorCard';

export default function BrandHome() {
  const { brandProfile: b, account, plan } = useAuth();
  const featured = useQuery({ queryKey: ['creators', 'featured'], queryFn: () => api('/creators', { query: { sort: 'rating', limit: 8 } }) });
  const posts = useQuery({ queryKey: ['hire-posts', 'mine'], queryFn: () => api('/hire-posts/mine') });
  const livePosts = (posts.data?.items || []).filter((p) => ['open', 'filled', 'awaiting_payment'].includes(p.status)).slice(0, 4);
  const incomplete = !b?.companyName;
  const orders = useQuery({ queryKey: ['orders', 'brand', '', 1], queryFn: () => api('/orders') });
  const recent = orders.data?.items.slice(0, 5) || [];
  const needs = recent.filter((o) => o.status === 'delivered' || o.status === 'awaiting_payment');
  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Welcome{account?.name ? `, ${account.name.split(' ')[0]}` : ''}</h1>
        {plan && <Link to="/brand/billing" className="chip bg-brand-tint text-brand-dark">{plan.name} plan · {plan.visibleCreators === -1 ? 'all creators' : `${plan.visibleCreators} creators`}</Link>}
      </div>
      {incomplete && <Alert kind="info">Add your company details so creators know who they are working with. <Link to="/brand/profile" className="font-semibold underline">Complete your profile</Link></Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card flex flex-col items-start gap-3 p-6">
          <h2 className="text-lg font-bold">Post a hire</h2>
          <p className="text-muted">Set a fixed budget, say what videos you need, and let creators apply.</p>
          <Link to="/brand/hire-posts/new" className="btn-primary mt-auto">Post a hire</Link>
        </div>
        <div className="card flex flex-col items-start gap-3 p-6">
          <h2 className="text-lg font-bold">Find creators</h2>
          <p className="text-muted">Filter by platform, category, price, followers and location.</p>
          <Link to="/creators" className="btn-outline mt-auto">Browse creators</Link>
        </div>
      </div>
      {livePosts.length > 0 && (
        <section className="card flex flex-col gap-2 p-6" aria-labelledby="posts">
          <div className="flex items-center justify-between"><h2 id="posts" className="text-lg font-bold">Your hire posts</h2><Link to="/brand/hire-posts" className="text-sm font-semibold text-brand">All hire posts</Link></div>
          {livePosts.map((p) => (
            <Link key={p._id} to={`/brand/hire-posts/${p._id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFEFF4] p-4 hover:bg-soft">
              <span><strong>{p.title}</strong><br /><span className="text-sm text-muted">{p.proposalCount || 0} applicant(s) · {p.hiredCount}/{p.slots} hired · {formatBDT(p.price)} each</span></span>
              <Badge map={POST_STATUS} status={p.status} />
            </Link>
          ))}
        </section>
      )}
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
      <section aria-labelledby="featured" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="featured" className="text-xl font-bold">Featured creators</h2>
          <Link to="/creators" className="text-sm font-semibold text-brand">See all creators</Link>
        </div>
        {featured.data?.items?.length ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-5">
            {featured.data.items.map((c) => <CreatorCard key={c._id} c={c} />)}
          </div>
        ) : <p className="text-muted">{featured.isPending ? 'Loading creators…' : 'Creators are joining now. Check back soon.'}</p>}
      </section>
    </div>
  );
}
