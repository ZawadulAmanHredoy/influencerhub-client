import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { cld } from '../../lib/format';
import { formatDateTime } from '../../lib/orders';
import { EmptyState, PageSpinner } from '../../components/ui';
import ChatPanel from '../../components/ChatPanel';

export default function Messages({ side }) {
  const { id } = useParams();
  const { data, isPending } = useQuery({ queryKey: ['conversations'], queryFn: () => api('/conversations'), refetchInterval: 15000 });
  if (isPending) return <PageSpinner />;

  const items = data.items;
  const current = items.find((c) => c._id === id);
  const nameOf = (c) => (side === 'brand' ? c.creator?.displayName : c.brand?.companyName || 'Brand');
  const imgOf = (c) => (side === 'brand' ? c.creator?.avatarUrl : c.brand?.logoUrl);

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Messages</h1>
      {items.length === 0 ? (
        <EmptyState title="No conversations yet" action={side === 'brand' ? <Link to="/creators" className="btn-primary">Find a creator</Link> : null}>
          {side === 'brand' ? 'Open a creator profile and press Message to ask a question before you order.' : 'Brands can message you from your profile.'}
        </EmptyState>
      ) : (
        <div className="flex flex-wrap items-start gap-6">
          <ul className={`card flex min-w-0 flex-[1_1_260px] flex-col divide-y divide-[#EFEFF4] overflow-hidden ${id ? 'hidden md:flex' : ''}`}>
            {items.map((c) => (
              <li key={c._id}>
                <Link to={`/${side}/messages/${c._id}`} className={`flex items-center gap-3 p-4 hover:bg-soft ${c._id === id ? 'bg-brand-soft' : ''}`}>
                  <span className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-brand-tint">{imgOf(c) && <img src={cld(imgOf(c), 'c_fill,w_80,h_80')} alt="" className="h-full w-full object-cover" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2"><strong className="truncate">{nameOf(c)}</strong>{c.unreadCount > 0 && <span className="chip bg-brand text-white">{c.unreadCount}</span>}</span>
                    <span className="block truncate text-sm text-muted">{c.lastMessage?.text || 'No messages yet'}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <section className="card flex min-w-0 flex-[999_1_480px] flex-col gap-3 p-5" aria-label="Conversation">
            {current ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <Link to={`/${side}/messages`} className="text-sm font-semibold text-brand md:hidden">← All</Link>
                  <h2 className="text-lg font-bold">{nameOf(current)}</h2>
                  {side === 'brand' && current.creator?.slug && <Link to={`/c/${current.creator.slug}`} className="text-sm font-semibold text-brand">View profile</Link>}
                </div>
                {current.lastMessage?.at && <p className="text-xs text-muted">Last message {formatDateTime(current.lastMessage.at)}</p>}
                <ChatPanel conversationId={current._id} />
              </>
            ) : <p className="text-muted">Choose a conversation.</p>}
          </section>
        </div>
      )}
    </div>
  );
}
