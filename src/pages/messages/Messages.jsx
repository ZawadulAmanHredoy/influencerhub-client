import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { StatusBadge, shortWhen } from '../../lib/orders';
import { useOrdersWith } from '../../lib/needs';
import { EmptyState, ErrorState, PageHeader, PageSkeleton, Spinner } from '../../components/ui';
import { Icon } from '../../components/icons';
import ChatPanel from '../../components/ChatPanel';
import { Avatar } from '../../components/Media';

// Ids from a field that may be an id string or an object with _id.
const ids = (...vals) => vals.map((v) => (v && typeof v === 'object' ? v._id : v)).filter(Boolean).map(String);

/**
 * A conversation is between one brand and one creator, so its orders are this account's orders with the same
 * person. Matched by id on the frontend; if the ids aren't there, no orders are shown rather than guessing.
 */
function ordersWith(c, orders, side) {
  const person = side === 'brand' ? ids(c.creator, c.creatorId) : ids(c.brand, c.brandId, c.brandProfile, c.brandProfileId);
  if (!person.length) return [];
  return orders.filter((o) => (side === 'brand' ? ids(o.creator, o.creatorId) : ids(o.brandProfile, o.brandId, o.brand)).some((x) => person.includes(x)));
}

export default function Messages({ side }) {
  const { id } = useParams();
  const { data, isPending, isError, isFetching, refetch } = useQuery({ queryKey: ['conversations'], queryFn: () => api('/conversations'), refetchInterval: 15000 });
  const orders = useOrdersWith(side, '');

  // A conversation that was just started may not be in the cached list yet: fetch it once.
  const missing = Boolean(id && data && !data.items.some((c) => c._id === id));
  useEffect(() => { if (missing) refetch(); }, [missing, id, refetch]);

  if (isPending) return <PageSkeleton shape="chat" />;
  if (isError && !data) return <ErrorState title="Could not load your messages" onRetry={refetch} />;

  const items = data.items;
  const current = items.find((c) => c._id === id);
  const nameOf = (c) => (side === 'brand' ? c.creator?.displayName : c.brand?.companyName || 'Brand');
  const imgOf = (c) => (side === 'brand' ? c.creator?.avatarUrl : c.brand?.logoUrl);
  const allLink = `/${side}/messages`;
  const linked = current ? ordersWith(current, orders.data?.items || [], side) : [];

  return (
    // The page is exactly the height the layout gives it: only the conversation list and the message list scroll.
    <div className="flex min-h-0 flex-1 flex-col gap-[clamp(1rem,2.5vw,1.5rem)]">
      {/* On phones an open conversation gets the whole screen, so the page title steps aside. */}
      <div className={id ? 'sr-only md:not-sr-only' : ''}><PageHeader title="Messages" /></div>
      {items.length === 0 && !id ? (
        <EmptyState title="No conversations yet" action={side === 'brand' ? <Link to="/creators" className="btn-primary">Find a creator</Link> : null}>
          {side === 'brand' ? 'Open a creator profile and press Message to ask a question before you order.' : 'Brands can message you from your profile.'}
        </EmptyState>
      ) : (
        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] gap-[clamp(1rem,2.5vw,1.5rem)] md:grid-cols-[minmax(15rem,20rem)_minmax(0,1fr)]">
          {items.length > 0 && (
            <ul aria-label="Conversations" className={`card min-h-0 min-w-0 flex-col divide-y divide-line self-start overflow-y-auto overscroll-contain max-h-full ${id ? 'hidden md:flex' : 'flex'}`}>
              {items.map((c) => (
                <li key={c._id}>
                  {/* Selected state is a purple tint; unread counts are solid purple. */}
                  <Link to={`/${side}/messages/${c._id}`} aria-current={c._id === id ? 'page' : undefined} className={`flex min-h-16 items-center gap-3 px-4 py-3 transition ${c._id === id ? 'bg-accent-soft' : 'hover:bg-surface-2'}`}>
                    <Avatar src={imgOf(c)} name={nameOf(c)} transform="c_fill,w_88,h_88,q_auto,f_auto" className="aspect-square w-11 text-sm" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <strong className={`truncate ${c._id === id ? 'text-accent-fg' : ''}`}>{nameOf(c)}</strong>
                        {c.lastMessage?.at && <time dateTime={c.lastMessage.at} className={`shrink-0 text-xs tabular-nums ${c.unreadCount > 0 ? 'font-semibold text-ink' : 'text-muted'}`}>{shortWhen(c.lastMessage.at)}</time>}
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className={`block truncate text-sm ${c.unreadCount > 0 ? 'font-medium text-ink' : 'text-muted'}`}>{c.lastMessage?.text || 'No messages yet'}</span>
                        {c.unreadCount > 0 && <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[0.6875rem] font-bold text-on-brand tabular-nums">{c.unreadCount}<span className="sr-only"> unread</span></span>}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {/* On phones the conversation panel only shows once one is open. */}
          <section className={`card min-h-0 min-w-0 flex-col gap-3 p-[clamp(1rem,3vw,1.25rem)] ${id ? 'flex' : 'hidden md:flex'} ${items.length === 0 ? 'md:col-span-2' : ''}`} aria-label="Conversation">
            {id && <Link to={allLink} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start text-sm font-semibold text-muted hover:text-ink md:hidden"><Icon name="arrowLeft" />All conversations</Link>}
            {current ? (
              <>
                <div className="flex shrink-0 flex-col gap-2 border-b border-line pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <h2 className="min-w-0 text-h3 font-bold break-words">{nameOf(current)}</h2>
                    {side === 'brand' && current.creator?.slug && <Link to={`/c/${current.creator.slug}`} className="link inline-flex min-h-11 items-center text-sm">View profile</Link>}
                  </div>
                  {/* Each chat links to its orders, so a question about an order is one tap from the order itself. */}
                  {linked.length > 0 && (
                    <ul aria-label={`Orders with ${nameOf(current)}`} className="flex flex-wrap gap-2">
                      {linked.slice(0, 3).map((o) => (
                        <li key={o._id}>
                          <Link to={`/${side}/orders/${o._id}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line py-1 pr-2 pl-3.5 text-sm transition hover:border-line-strong hover:bg-surface-2">
                            <Icon name="box" className="h-4 w-4 text-muted" />
                            <span className="font-semibold">Order {o.number}</span>
                            <StatusBadge status={o.status} side={side} />
                          </Link>
                        </li>
                      ))}
                      {linked.length > 3 && <li><Link to={`/${side}/orders`} className="link inline-flex min-h-11 items-center text-sm">All orders</Link></li>}
                    </ul>
                  )}
                </div>
                <ChatPanel conversationId={current._id} fill className="flex-1" />
              </>
            ) : id && isFetching ? (
              <p className="flex items-center gap-2 text-muted" role="status"><Spinner className="h-4 w-4 text-brand-fg" />Opening this conversation…</p>
            ) : id ? (
              <div className="flex flex-col items-start gap-3" role="alert">
                <p className="text-muted">This conversation could not be found. It may have been removed, or you may not have access to it.</p>
                <div className="flex flex-wrap gap-3">
                  <button type="button" className="btn-outline" onClick={() => refetch()}>Try again</button>
                  <Link to={allLink} className="btn-ghost">All conversations</Link>
                </div>
              </div>
            ) : <p className="text-muted">Choose a conversation.</p>}
          </section>
        </div>
      )}
    </div>
  );
}
