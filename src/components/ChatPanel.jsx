import { Fragment, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../auth/AuthProvider';
import { clockTime, dayLabel } from '../lib/orders';
import { Skeleton, Spinner } from './ui';
import { Icon } from './icons';

const day = (v) => new Date(v).toDateString();

/** fill: the panel takes the height it is given and only the message list scrolls (the Messages page).
 *  Without it the list is capped so an embedded chat (the order page) stays compact. */
export default function ChatPanel({ conversationId, className = '', fill = false }) {
  const { account } = useAuth();
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const list = useRef(null);
  const key = ['messages', conversationId];
  const { data, isPending, refetch } = useQuery({
    queryKey: key,
    queryFn: () => api(`/conversations/${conversationId}/messages`),
    refetchInterval: 5000,
    enabled: Boolean(conversationId),
  });
  const send = useMutation({
    mutationFn: (t) => api(`/conversations/${conversationId}/messages`, { method: 'POST', body: { text: t } }),
    onSuccess: () => { setText(''); qc.invalidateQueries({ queryKey: key }); qc.invalidateQueries({ queryKey: ['conversations'] }); },
  });

  const items = data?.items || [];
  const count = items.length;
  // Scroll only the message list, never the page, so the order page doesn't jump to the chat.
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [count]);

  return (
    <div className={`flex min-h-0 flex-col gap-3 ${className}`}>
      {data && !data.contactsVisible && (
        <p className="flex shrink-0 items-start gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-xs leading-relaxed text-muted"><Icon name="shield" className="mt-px h-4 w-4 text-success-fg" /><span>For your safety, phone numbers, emails and links are always hidden. Keep chat and payments on InfluencerHub.</span></p>
      )}
      <div ref={list} className={`flex min-h-[8rem] flex-1 flex-col ${fill ? '' : 'max-h-[min(26rem,60vh)]'} overflow-y-auto overscroll-contain pr-1`} aria-live="polite">
        {isPending ? (
          <div role="status" className="flex flex-1 flex-col justify-end gap-2"><span className="sr-only">Loading messages</span>
            {['w-1/2 self-start', 'w-2/5 self-end', 'w-3/5 self-start', 'w-1/3 self-end'].map((c) => <Skeleton key={c} className={`h-10 rounded-2xl ${c}`} />)}
          </div>
        ) : !data ? (
          <p className="text-sm text-danger-fg" role="alert">Could not load messages. <button type="button" className="font-semibold underline" onClick={() => refetch()}>Try again</button></p>
        ) : count === 0 ? <p className="m-auto text-sm text-muted">No messages yet. Say hello.</p> : items.map((m, i) => {
          const mine = String(m.from) === String(account?._id);
          const prev = items[i - 1];
          const next = items[i + 1];
          const newDay = !prev || day(prev.createdAt) !== day(m.createdAt);
          // Messages from one person in a row sit close together; the time shows once, under the last of them.
          const sameAsNext = next && String(next.from) === String(m.from) && day(next.createdAt) === day(m.createdAt) && new Date(next.createdAt) - new Date(m.createdAt) < 600000;
          const sameAsPrev = prev && !newDay && String(prev.from) === String(m.from);
          return (
            <Fragment key={m._id}>
              {newDay && <p className="my-3 self-center rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-muted">{dayLabel(m.createdAt)}</p>}
              <div className={`flex max-w-[85%] flex-col ${mine ? 'items-end self-end' : 'items-start self-start'} ${sameAsPrev ? 'mt-1' : 'mt-3'}`}>
                <div className={`rounded-2xl px-3.5 py-2 text-[0.9375rem] leading-relaxed ${mine ? 'rounded-br-md bg-ink text-canvas' : 'rounded-bl-md bg-surface-2 text-ink'}`}>
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                </div>
                {!sameAsNext && <p className="mt-1 px-1 text-[0.6875rem] text-muted">{clockTime(m.createdAt)}{m.masked ? ' · contact details hidden' : ''}</p>}
                {sameAsNext && m.masked && <p className="mt-1 px-1 text-[0.6875rem] text-muted">contact details hidden</p>}
              </div>
            </Fragment>
          );
        })}
      </div>
      <form className="flex shrink-0 gap-2 border-t border-line pt-3" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send.mutate(text.trim()); }}>
        <label htmlFor={`msg-${conversationId}`} className="sr-only">Message</label>
        <input id={`msg-${conversationId}`} className="input" maxLength={2000} placeholder="Write a message" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="group btn-primary w-11 shrink-0 px-0" aria-label="Send" disabled={send.isPending || !text.trim()}>
          {send.isPending ? <Spinner className="h-4 w-4" /> : <Icon name="send" className="h-[1.125rem] w-[1.125rem] transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />}
        </button>
      </form>
      {send.isError && <p className="text-sm text-danger-fg" role="alert">{send.error.message}</p>}
    </div>
  );
}
