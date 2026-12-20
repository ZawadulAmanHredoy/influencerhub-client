import { useEffect, useState } from 'react';
import { Icon } from './icons';

/**
 * Says when the browser loses its connection, and again briefly when it's back. Requests pause while
 * offline and the data reloads by itself on reconnect (TanStack Query does this), so nothing else is needed.
 */
export default function NetworkStatus() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  const [backAgain, setBackAgain] = useState(false);

  useEffect(() => {
    let timer;
    const off = () => { clearTimeout(timer); setBackAgain(false); setOnline(false); };
    const on = () => { setOnline(true); setBackAgain(true); timer = setTimeout(() => setBackAgain(false), 3000); };
    window.addEventListener('offline', off);
    window.addEventListener('online', on);
    return () => { window.removeEventListener('offline', off); window.removeEventListener('online', on); clearTimeout(timer); };
  }, []);

  const show = !online || backAgain;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[55] flex justify-center px-4">
      {show && (
        <p className="on-dark flex max-w-[28rem] animate-toast items-center gap-2.5 rounded-full bg-sidebar py-2.5 pr-4 pl-3 text-sm font-semibold text-white shadow-pop">
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${online ? 'bg-white text-ink' : 'bg-white/15'}`}>
            <Icon name={online ? 'check' : 'alert'} className="h-4 w-4" />
          </span>
          {online ? 'Back online.' : "You're offline. Pages will reload when your connection is back."}
        </p>
      )}
    </div>
  );
}
