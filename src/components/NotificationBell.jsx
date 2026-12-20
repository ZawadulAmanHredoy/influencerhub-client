import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { formatDateTime, shortWhen } from '../lib/orders';
import { Icon } from './icons';
import { Skeleton } from './ui';

const GAP = 8;
const EDGE = 8;

/**
 * Works out where the panel goes so it never leaves the viewport. It's kept compact: at most 440px or 60% of
 * the screen's height, whichever is less, and the list scrolls inside it. On phones it opens as a sheet along
 * the bottom of the screen, with the same cap.
 * prefer: 'down' opens below the bell (top bar), 'up' opens above it (bottom of the sidebar).
 * It flips to the other side when the preferred side is too short, and is clamped horizontally.
 */
function place(trigger, prefer) {
  const r = trigger.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const cap = Math.min(440, vh * 0.6);
  if (vw < 640) return { side: 'sheet', left: EDGE, width: vw - EDGE * 2, bottom: EDGE, maxHeight: Math.min(480, vh * 0.7) };
  const width = Math.min(352, vw - EDGE * 2);
  const below = vh - r.bottom - GAP - EDGE;
  const above = r.top - GAP - EDGE;
  const wanted = 260;
  let side = prefer;
  if (side === 'down' && below < wanted && above > below) side = 'up';
  if (side === 'up' && above < wanted && below > above) side = 'down';
  // A bell on the left half of the screen (the sidebar) lines up with the panel's left edge;
  // one on the right (the phone top bar) lines up with its right edge.
  const left = r.left + r.width / 2 < vw / 2 ? r.left : r.right - width;
  return {
    side,
    left: Math.max(EDGE, Math.min(left, vw - width - EDGE)),
    width,
    top: side === 'down' ? r.bottom + GAP : undefined,
    bottom: side === 'up' ? vh - r.top + GAP : undefined,
    maxHeight: Math.max(160, Math.min(cap, side === 'down' ? below : above)),
  };
}

export default function NotificationBell({ dark = false, align = 'down' }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  // Items that were unread when the panel opened stay highlighted until it closes,
  // even though opening marks them all as read.
  const [fresh, setFresh] = useState(() => new Set());
  const trigger = useRef(null);
  const panel = useRef(null);
  const heading = useRef(null);
  const [pos, setPos] = useState(null);
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['notifications'], queryFn: () => api('/notifications'), refetchInterval: 30000 });
  const readAll = useMutation({ mutationFn: () => api('/notifications/read-all', { method: 'POST' }), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });

  const reposition = useCallback(() => { if (trigger.current) setPos(place(trigger.current, align)); }, [align]);

  // Measure before paint so the panel never flashes in the wrong place.
  useLayoutEffect(() => { if (open) reposition(); }, [open, reposition]);

  useEffect(() => {
    if (!open) return undefined;
    heading.current?.focus();
    const inside = (t) => trigger.current?.contains(t) || panel.current?.contains(t);
    const close = (e) => { if (!inside(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    window.addEventListener('resize', reposition);
    // Capture so scrolling inside the sidebar or any other container keeps the panel attached.
    window.addEventListener('scroll', reposition, true);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [open, reposition]);

  // Tabbing out of the panel closes it, so it never sits open behind the focus.
  function onBlur(e) {
    const next = e.relatedTarget;
    if (next && !panel.current?.contains(next) && !trigger.current?.contains(next)) setOpen(false);
  }

  const unread = data?.unread || 0;
  function toggle() {
    if (!open) {
      setFresh(new Set((data?.items || []).filter((n) => !n.read).map((n) => n._id)));
      if (unread) readAll.mutate();
    }
    setOpen(!open);
  }

  return (
    <>
      <button ref={trigger} type="button" aria-expanded={open} aria-haspopup="dialog" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} onClick={toggle}
        className={`relative flex h-11 w-11 items-center justify-center rounded-xl transition ${dark ? 'text-sidebar-text hover:bg-sidebar-2 hover:text-white' : 'text-ink-2 hover:bg-surface-2'}`}>
        <Icon name="bell" className={`h-[1.375rem] w-[1.375rem] origin-top ${unread ? 'motion-safe:animate-ring' : ''}`} />
        {/* A small count on the bell's top-right corner, always smaller than the bell, in rem so it scales with it. */}
        {unread > 0 && <span aria-hidden="true" className="absolute top-[0.45rem] right-[0.4rem] flex h-4 min-w-4 items-center justify-center rounded-full bg-sun px-[0.2rem] text-[0.625rem] leading-none font-bold text-on-sun tabular-nums ring-2 ring-sidebar">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && pos && createPortal(
        <div ref={panel} role="dialog" aria-label="Notifications" onBlur={onBlur}
          style={{ left: pos.left, top: pos.top, bottom: pos.bottom, width: pos.width, maxHeight: pos.maxHeight }}
          className={`fixed z-[60] flex animate-pop flex-col overflow-hidden rounded-2xl border border-line bg-surface text-ink shadow-pop ${pos.side === 'sheet' ? 'origin-bottom' : pos.side === 'up' ? 'origin-bottom-left' : 'origin-top-right'}`}>
          <div className="flex shrink-0 items-baseline justify-between gap-3 border-b border-line px-4 py-2.5">
            <p ref={heading} tabIndex={-1} className="font-display text-base font-bold focus:outline-none">Notifications</p>
            {fresh.size > 0 && <p className="text-xs font-semibold text-brand-fg">{fresh.size} new</p>}
          </div>
          {isPending ? (
            <div role="status" className="flex flex-col gap-3 px-4 py-4"><span className="sr-only">Loading notifications</span>
              {[0, 1, 2].map((i) => <div key={i} className="flex gap-3"><Skeleton className="h-8 w-8 shrink-0 rounded-full" /><div className="flex flex-1 flex-col gap-2"><Skeleton className="h-3.5 w-2/3" /><Skeleton className="h-3 w-5/6" /></div></div>)}
            </div>
          ) : isError && !data ? (
            <div role="alert" className="flex flex-col items-center gap-2 px-4 py-8 text-center">
              <p className="text-sm text-muted">Could not load notifications.</p>
              <button type="button" className="btn-outline min-h-10 text-sm" onClick={() => refetch()}>Try again</button>
            </div>
          ) : !data?.items.length ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 text-muted"><Icon name="bell" className="h-5 w-5" /></span>
              <p className="text-sm text-muted">You're all caught up.</p>
            </div>
          ) : (
            <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-1">
              {data.items.map((n) => {
                const isNew = fresh.has(n._id);
                // The icon follows where the notification leads: an order, a chat, or neither.
                const icon = n.link?.includes('/messages') ? 'chat' : n.link?.includes('/orders') ? 'box' : 'bell';
                const body = (
                  <>
                    <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${isNew ? 'bg-brand text-on-brand' : 'bg-surface-2 text-muted'}`}><Icon name={icon} className="h-3.5 w-3.5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="min-w-0 truncate text-sm font-semibold">{n.title}{isNew && <span className="sr-only"> (new)</span>}</span>
                        <time dateTime={n.createdAt} title={formatDateTime(n.createdAt)} className="shrink-0 text-xs text-muted">{shortWhen(n.createdAt)}</time>
                      </span>
                      {n.body && <span className="mt-0.5 line-clamp-2 text-sm break-words text-ink-2">{n.body}</span>}
                    </span>
                  </>
                );
                const cls = 'flex gap-3 px-4 py-2.5';
                return (
                  <li key={n._id}>
                    {/* A notification without a link is just text, not a link to "#". */}
                    {n.link
                      ? <Link to={n.link} onClick={() => setOpen(false)} className={`${cls} transition hover:bg-surface-2`}>{body}</Link>
                      : <div className={cls}>{body}</div>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
