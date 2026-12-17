import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../auth/AuthProvider';
import { formatDateTime } from '../lib/orders';
import { Spinner } from './ui';

/** Messages for one conversation, refreshed every few seconds. */
export default function ChatPanel({ conversationId, className = '' }) {
  const { account } = useAuth();
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const bottom = useRef(null);
  const key = ['messages', conversationId];
  const { data, isPending } = useQuery({
    queryKey: key,
    queryFn: () => api(`/conversations/${conversationId}/messages`),
    refetchInterval: 5000,
    enabled: Boolean(conversationId),
  });
  const send = useMutation({
    mutationFn: (t) => api(`/conversations/${conversationId}/messages`, { method: 'POST', body: { text: t } }),
    onSuccess: () => { setText(''); qc.invalidateQueries({ queryKey: key }); qc.invalidateQueries({ queryKey: ['conversations'] }); },
  });

  const count = data?.items.length;
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'nearest' }); }, [count]);

  return (
    <div className={`flex min-h-0 flex-col gap-3 ${className}`}>
      {data && !data.contactsVisible && (
        <p className="rounded-lg bg-soft px-3 py-2 text-xs text-muted">For your safety, phone numbers and emails are hidden until an order is accepted. Keep payments on InfluencerHub.</p>
      )}
      <div className="flex max-h-[420px] min-h-[160px] flex-1 flex-col gap-2 overflow-y-auto pr-1" aria-live="polite">
        {isPending ? <Spinner /> : data.items.length === 0 ? <p className="text-sm text-muted">No messages yet. Say hello.</p> : data.items.map((m) => {
          const mine = String(m.from) === String(account?._id);
          return (
            <div key={m._id} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${mine ? 'self-end rounded-br-sm bg-brand-tint' : 'self-start rounded-bl-sm bg-[#F1F1F5]'}`}>
              <p className="whitespace-pre-wrap break-words">{m.text}</p>
              <p className="mt-1 text-[11px] text-muted">{formatDateTime(m.createdAt)}{m.masked ? ' · contact details hidden' : ''}</p>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send.mutate(text.trim()); }}>
        <label htmlFor={`msg-${conversationId}`} className="sr-only">Message</label>
        <input id={`msg-${conversationId}`} className="input" maxLength={2000} placeholder="Write a message" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="btn-dark w-11 shrink-0 px-0" aria-label="Send" disabled={send.isPending || !text.trim()}>
          {send.isPending ? <Spinner className="h-4 w-4" /> : <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 12l16-8-6 16-2-7z" /></svg>}
        </button>
      </form>
      {send.isError && <p className="text-sm text-red-700" role="alert">{send.error.message}</p>}
    </div>
  );
}
