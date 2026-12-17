import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/orders';

export default function NotificationBell({ dark = false }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const { data } = useQuery({ queryKey: ['notifications'], queryFn: () => api('/notifications'), refetchInterval: 30000 });
  const readAll = useMutation({ mutationFn: () => api('/notifications/read-all', { method: 'POST' }), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const unread = data?.unread || 0;
  return (
    <div className="relative" ref={box}>
      <button type="button" aria-expanded={open} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} onClick={() => { setOpen(!open); if (!open && unread) readAll.mutate(); }}
        className={`relative flex h-11 w-11 items-center justify-center rounded-[10px] ${dark ? 'text-[#C9CAD3] hover:text-white' : 'text-ink-2 hover:bg-soft'}`}>
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>
        {unread > 0 && <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sun px-1 text-[10px] font-bold text-ink">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-white text-ink shadow-lg md:left-0 md:right-auto">
          <p className="border-b border-line px-4 py-3 font-bold">Notifications</p>
          <ul className="max-h-96 overflow-y-auto">
            {!data?.items.length ? <li className="px-4 py-6 text-sm text-muted">Nothing yet.</li> : data.items.map((n) => (
              <li key={n._id} className="border-b border-[#F4F4F7] last:border-0">
                <Link to={n.link || '#'} onClick={() => setOpen(false)} className={`block px-4 py-3 hover:bg-soft ${n.read ? '' : 'bg-brand-soft'}`}>
                  <p className="text-sm font-semibold">{n.title}</p>
                  {n.body && <p className="text-sm text-ink-2">{n.body}</p>}
                  <p className="mt-0.5 text-xs text-muted">{formatDateTime(n.createdAt)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
