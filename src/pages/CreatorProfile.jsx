import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { cld, formatBDT, formatCount, nicheLabel, PLATFORM_LABELS, PLATFORMS } from '../lib/format';
import { formatDate } from '../lib/orders';
import { Alert, EmptyState, PageSpinner, PlatformIcon } from '../components/ui';
import { useAuth } from '../auth/AuthProvider';

export default function CreatorProfile() {
  const { slug } = useParams();
  const { account, firebaseUser, loading } = useAuth();
  const navigate = useNavigate();
  const message = useMutation({
    mutationFn: (creatorId) => api('/conversations', { method: 'POST', body: { creatorId } }),
    onSuccess: ({ conversation }) => navigate(`/brand/messages/${conversation._id}`),
  });
  const { data, isPending, error } = useQuery({ queryKey: ['creator', slug], queryFn: () => api(`/creators/${slug}`), enabled: !loading && !!firebaseUser, retry: (n, e) => !e?.status && n < 2 });
  const [tab, setTab] = useState('all');

  if (!loading && !firebaseUser) return <div className="mx-auto max-w-xl px-6 py-16"><EmptyState title="Log in to see this creator" action={<div className="flex flex-wrap justify-center gap-3"><Link to="/login" state={{ from: `/c/${slug}` }} className="btn-primary">Log in</Link><Link to="/signup?role=brand" className="btn-outline">Create a brand account</Link></div>}>Creator profiles are open to signed-in brands.</EmptyState></div>;
  if (loading || isPending) return <PageSpinner />;
  if (error?.details?.code === 'plan_limit') return <div className="mx-auto max-w-xl px-6 py-16"><EmptyState title="This creator is outside your plan" action={<div className="flex flex-wrap justify-center gap-3"><Link to="/brand/billing" className="btn-primary">See plans</Link><Link to="/brand/hire-posts/new" className="btn-outline">Post a hire</Link></div>}>Upgrade to see more creators. If this creator applies to one of your hire posts, you can see their profile on any plan.</EmptyState></div>;
  if (error) return <div className="mx-auto max-w-xl px-6 py-16"><EmptyState title="Creator not found" action={<Link to="/creators" className="btn-primary">Browse creators</Link>} /></div>;

  const { profile: p, portfolio, packages, reviews = [] } = data;
  const canOrder = !p.isPreview && (!firebaseUser || account?.role === 'brand');
  const orderLink = (id) => (firebaseUser ? `/checkout/${id}` : '/login');
  const platformsWithWork = PLATFORMS.filter((pl) => portfolio.some((i) => i.platform === pl));
  const shown = tab === 'all' ? portfolio : portfolio.filter((i) => i.platform === tab);

  return (
    <div>
      {p.isPreview && <div className="mx-auto max-w-[1200px] px-6 pt-4"><Alert kind="info">Preview: this profile is not public yet.</Alert></div>}
      <div className="h-40 bg-brand-tint md:h-56" style={p.coverUrl ? { backgroundImage: `url(${cld(p.coverUrl, 'c_fill,w_1600,h_448,q_auto,f_auto')})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined} />
      <div className="mx-auto flex max-w-[1200px] flex-wrap gap-10 px-6 pb-16">
        <div className="min-w-0 flex-[999_1_560px]">
          <div className="-mt-12 flex flex-wrap items-end gap-5">
            <div className="h-28 w-28 shrink-0 overflow-hidden rounded-full border-4 border-white bg-[#FFE3D6]">
              {p.avatarUrl && <img src={cld(p.avatarUrl, 'c_fill,w_224,h_224,q_auto,f_auto')} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="pb-1">
              <h1 className="text-3xl font-bold">{p.displayName}{p.verified && <span className="ml-2 align-middle chip bg-brand-tint text-brand-dark">Verified</span>}</h1>
              <p className="text-muted">{[p.headline, p.city || p.division].filter(Boolean).join(' · ')}</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {p.niches?.map((n) => <span key={n} className="chip bg-soft text-ink-2 border border-line">{nicheLabel(n)}</span>)}
            {p.languages?.map((l) => <span key={l} className="chip bg-white text-muted border border-line">{l}</span>)}
          </div>

          {p.socials?.length > 0 && (
            <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
              {p.socials.map((s) => (
                <li key={s.platform + s.handle} className="card flex items-center gap-3 p-3">
                  <PlatformIcon platform={s.platform} className="h-6 w-6 text-ink-2" />
                  <div className="min-w-0">
                    {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="block truncate font-semibold hover:text-brand">@{s.handle.replace(/^@/, '')}</a> : <span className="block truncate font-semibold">@{s.handle.replace(/^@/, '')}</span>}
                    <span className="text-sm text-muted">{formatCount(s.followers)} followers</span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {p.bio && <section className="mt-8"><h2 className="text-xl font-bold">About</h2><p className="mt-3 whitespace-pre-line leading-relaxed text-ink-2">{p.bio}</p></section>}

          <section className="mt-10" aria-labelledby="work">
            <h2 id="work" className="text-xl font-bold">Sample work</h2>
            {platformsWithWork.length > 1 && (
              <div role="tablist" className="mt-4 flex flex-wrap gap-2">
                {['all', ...platformsWithWork].map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)}
                    className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${tab === t ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink-2'}`}>
                    {t === 'all' ? 'All' : PLATFORM_LABELS[t]}
                  </button>
                ))}
              </div>
            )}
            {shown.length ? (
              <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
                {shown.map((item) => (
                  <figure key={item._id} className="overflow-hidden rounded-2xl border border-line bg-black">
                    {item.mediaType === 'video' ? (
                      <video src={item.mediaUrl} poster={item.thumbnailUrl} controls preload="none" playsInline className="aspect-[9/16] w-full object-cover" />
                    ) : (
                      <img src={cld(item.mediaUrl, 'c_fill,w_400,h_711,q_auto,f_auto')} alt={item.caption || 'Sample work'} loading="lazy" className="aspect-[9/16] w-full object-cover" />
                    )}
                    <figcaption className="bg-white px-3 py-2 text-sm"><span className="font-semibold">{PLATFORM_LABELS[item.platform]}</span>{item.caption && <span className="text-muted"> · {item.caption}</span>}</figcaption>
                  </figure>
                ))}
              </div>
            ) : <p className="mt-3 text-muted">No samples yet.</p>}
          </section>

          <section className="mt-10" aria-labelledby="reviews">
            <h2 id="reviews" className="text-xl font-bold">Reviews {p.ratingCount > 0 && <span className="font-normal text-muted">· ★ {p.ratingAvg.toFixed(1)} ({p.ratingCount})</span>}</h2>
            {reviews.length === 0 ? <p className="mt-3 text-muted">No reviews yet.</p> : (
              <ul className="mt-4 flex flex-col gap-3">
                {reviews.map((r) => (
                  <li key={r._id} className="card p-4">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="text-[#B86E00]" aria-label={`${r.rating} out of 5 stars`}>{'★'.repeat(r.rating)}<span className="text-[#D5D6DD]">{'★'.repeat(5 - r.rating)}</span></span>
                      <span className="text-sm text-muted">{r.brandName || 'Brand'} · {formatDate(r.createdAt)}</span>
                    </div>
                    {r.comment && <p className="mt-2 text-ink-2">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="min-w-0 flex-[1_1_320px] pt-6 lg:sticky lg:top-6 lg:self-start" aria-labelledby="pk">
          <h2 id="pk" className="text-xl font-bold">Packages</h2>
          <div className="mt-4 flex flex-col gap-4">
            {packages.length ? packages.map((pk) => (
              <div key={pk._id} className="card flex flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-muted"><PlatformIcon platform={pk.platform} />{PLATFORM_LABELS[pk.platform]}</span>
                    <h3 className="mt-1 text-lg font-bold">{pk.title}</h3>
                  </div>
                  <span className="text-xl font-bold">{formatBDT(pk.price)}</span>
                </div>
                {pk.description && <p className="text-sm text-ink-2">{pk.description}</p>}
                <ul className="list-disc pl-5 text-sm text-ink-2">{pk.deliverables.map((d) => <li key={d}>{d}</li>)}</ul>
                <p className="text-sm text-muted">Delivery in {pk.deliveryDays} day{pk.deliveryDays > 1 ? 's' : ''} · {pk.revisions} revision{pk.revisions === 1 ? '' : 's'}</p>
                {canOrder && <Link to={orderLink(pk._id)} state={{ from: `/checkout/${pk._id}` }} className="btn-primary">Order this package</Link>}
              </div>
            )) : <p className="text-muted">No packages yet.</p>}
          </div>
          <p className="mt-4 text-sm text-muted">Your payment is held safely until you approve the content.</p>
          {account?.role === 'brand' && !p.isPreview && (
            <button type="button" className="btn-outline mt-4 w-full" disabled={message.isPending} onClick={() => message.mutate(p._id)}>Message {p.displayName.split(' ')[0]}</button>
          )}
          {!firebaseUser && <p className="mt-4 text-sm text-ink-2"><Link to="/signup" className="font-semibold text-brand">Sign up as a brand</Link> to order or send a message.</p>}
        </aside>
      </div>
    </div>
  );
}
