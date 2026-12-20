import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useMatches } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { api } from '../lib/api';
import { useNeedsYou } from '../lib/needs';
import { Logo, PageSkeleton } from './ui';
import NotificationBell from './NotificationBell';
import { Icon, MorphIcon } from './icons';
import { AnimatedOutlet, useIndicator } from './motion';

const MENUS = {
  creator: [
    { to: '/creator', label: 'Overview', end: true, icon: 'home' },
    { to: '/creator/work', label: 'Find work', icon: 'briefcase' },
    { to: '/creator/proposals', label: 'My proposals', icon: 'proposal' },
    { to: '/creator/orders', label: 'Orders', icon: 'orders', count: 'orders' },
    { to: '/creator/messages', label: 'Messages', icon: 'chat', count: 'messages' },
    { to: '/creator/profile', label: 'My profile', icon: 'user' },
    { to: '/creator/portfolio', label: 'Portfolio', icon: 'grid' },
    { to: '/creator/packages', label: 'Packages', icon: 'tag' },
    { to: '/creator/earnings', label: 'Earnings', icon: 'wallet' },
    { to: '/creator/payout', label: 'Payout details', icon: 'bank' },
    { to: '/creator/billing', label: 'Plan and billing', icon: 'receipt' },
  ],
  brand: [
    { to: '/brand', label: 'Overview', end: true, icon: 'home' },
    { to: '/brand/hire-posts', label: 'Hire posts', icon: 'briefcase' },
    { to: '/creators', label: 'Find creators', icon: 'search' },
    { to: '/brand/orders', label: 'Orders', icon: 'orders', count: 'orders' },
    { to: '/brand/messages', label: 'Messages', icon: 'chat', count: 'messages' },
    { to: '/brand/profile', label: 'Company profile', icon: 'building' },
    { to: '/brand/billing', label: 'Plan and billing', icon: 'receipt' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', end: true, icon: 'home' },
    { to: '/admin/creators', label: 'Creator approvals', icon: 'checkCircle' },
    { to: '/admin/orders', label: 'Orders and disputes', icon: 'orders', count: 'orders' },
    { to: '/admin/hire-posts', label: 'Hire posts', icon: 'briefcase' },
    { to: '/admin/flagged', label: 'Flagged accounts', icon: 'flag' },
    { to: '/admin/payouts', label: 'Payouts', icon: 'money' },
    { to: '/admin/settings', label: 'Settings', icon: 'gear' },
  ],
};

const ROLE_LABEL = { creator: 'Creator', brand: 'Brand', admin: 'Admin' };

const NEEDS_TEXT = { brand: 'waiting on you', creator: 'waiting on you', admin: 'disputes open' };

/** Counts beside Orders and Messages: orders waiting on this role, and unread messages. */
function useCounts(role) {
  const needs = useNeedsYou(role);
  const convos = useQuery({ queryKey: ['conversations'], queryFn: () => api('/conversations'), refetchInterval: 30000, enabled: role !== 'admin' });
  const unread = (convos.data?.items || []).reduce((n, c) => n + (c.unreadCount || 0), 0);
  return {
    orders: needs.count ? { label: needs.label, sr: `${needs.label} ${NEEDS_TEXT[role]}` } : null,
    messages: unread ? { label: unread > 99 ? '99+' : String(unread), sr: `${unread} unread` } : null,
  };
}

function Nav({ role, onNavigate }) {
  const { signOut, account } = useAuth();
  const counts = useCounts(role);
  const { pathname } = useLocation();
  // Tab indicator: one highlight slides to the current page's link instead of jumping.
  const [listRef, indicator] = useIndicator('[aria-current="page"]', [pathname]);
  const linkCls = ({ isActive }) =>
    `group relative z-10 flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.9375rem] transition-colors ${isActive ? 'font-semibold text-white' : 'text-sidebar-text hover:bg-sidebar-2/60 hover:text-white'}`;
  return (
    <>
      <div ref={listRef} className="relative flex flex-col gap-0.5">
        {indicator('rounded-xl bg-sidebar-active before:absolute before:top-1/2 before:left-0 before:h-5 before:w-1 before:-translate-y-1/2 before:rounded-r-full before:bg-white')}
        {MENUS[role].map((m) => {
          const c = m.count && counts[m.count];
          return (
            <NavLink key={m.to} to={m.to} end={m.end} className={linkCls} onClick={onNavigate}>
              {({ isActive }) => (
                <>
                  <Icon name={m.icon} className={`h-5 w-5 transition-transform duration-200 ${isActive ? 'text-sidebar-accent' : 'text-sidebar-muted group-hover:text-sidebar-text motion-safe:group-hover:scale-110'}`} />
                  <span className="min-w-0 flex-1 truncate">{m.label}</span>
                  {c && <span key={c.label} className="flex h-5 min-w-5 animate-pop items-center justify-center rounded-full bg-brand px-1.5 text-[0.6875rem] font-bold text-on-brand tabular-nums"><span aria-hidden="true">{c.label}</span><span className="sr-only">{c.sr}</span></span>}
                </>
              )}
            </NavLink>
          );
        })}
      </div>
      <div className="mt-6 flex flex-col gap-1 border-t border-sidebar-line pt-4 lg:mt-auto">
        <div className="flex items-center gap-3 pr-1 pb-2 pl-3">
          <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sidebar-2 font-display text-sm font-bold text-brand">{(account?.name || account?.email || '?').charAt(0).toUpperCase()}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">{account?.name || ROLE_LABEL[role]}</span>
            <span className="block truncate text-xs text-sidebar-muted">{ROLE_LABEL[role]} account</span>
          </span>
        </div>
        <button type="button" onClick={() => { onNavigate?.(); signOut(); }} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[0.9375rem] text-sidebar-text transition hover:bg-sidebar-2/60 hover:text-white">
          <Icon name="logout" className="h-5 w-5 text-sidebar-muted" />
          Log out
        </button>
      </div>
    </>
  );
}

export default function DashboardLayout({ role }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const panel = useRef(null);

  // The drawer closes on navigation and on Escape, and keeps the page behind it from scrolling.
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', esc);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.querySelector('a, button')?.focus();
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = overflow; };
  }, [open]);

  // A page marked fill gets exactly the viewport height: the page never scrolls, its own panes do.
  const fill = useMatches().some((m) => m.handle?.fill);

  return (
    <div className={`bg-canvas lg:flex ${fill ? 'flex h-dvh flex-col overflow-hidden lg:flex-row' : 'min-h-dvh'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-3 focus:shadow-pop">Skip to content</a>

      {/* Desktop: sticky sidebar */}
      <aside className="on-dark sticky top-0 hidden h-dvh w-[clamp(15rem,18vw,17rem)] shrink-0 flex-col overflow-y-auto bg-sidebar px-3 py-4 text-white lg:flex">
        {/* Notifications sit at the top, next to the logo, where people look for them. */}
        <div className="flex items-center justify-between gap-2 pb-5 pl-2">
          <Link to="/" aria-label="InfluencerHub home" className="flex items-center rounded-xl"><Logo dark /></Link>
          <NotificationBell dark />
        </div>
        <nav aria-label="Dashboard" className="flex flex-1 flex-col">
          <Nav role={role} />
        </nav>
      </aside>

      {/* Mobile and tablet: top bar and slide-over menu */}
      <div className="on-dark sticky top-0 z-30 flex min-h-16 shrink-0 items-center gap-1 bg-sidebar px-[clamp(0.75rem,3vw,1.5rem)] text-white lg:hidden">
        <button type="button" className="flex h-11 w-11 items-center justify-center rounded-xl text-sidebar-text hover:bg-sidebar-2 hover:text-white" aria-expanded={open} aria-controls="dash-menu" onClick={() => setOpen(true)}>
          <MorphIcon on={open} from="menu" to="close" />
          <span className="sr-only">Menu</span>
        </button>
        <Link to="/" aria-label="InfluencerHub home" className="mr-auto flex items-center rounded-xl"><Logo dark /></Link>
        <NotificationBell dark />
      </div>
      {/* Always in the page and moved by transitions, so closing it half-way through opening reverses smoothly. */}
      <div id="dash-menu" inert={!open} className={`on-dark fixed inset-0 z-40 transition-[visibility] duration-300 lg:hidden ${open ? 'visible' : 'invisible'}`}>
        <button type="button" aria-label="Close menu" tabIndex={-1} className={`absolute inset-0 bg-scrim/55 backdrop-blur-[3px] transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} onClick={() => setOpen(false)} />
        <nav ref={panel} aria-label="Dashboard" className={`relative flex h-full w-[min(18rem,85vw)] flex-col overflow-y-auto bg-sidebar px-3 py-4 text-white shadow-pop transition-transform duration-300 ease-out-expo motion-reduce:transition-none ${open ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between gap-2 px-2 pb-5">
            <Logo dark />
            <button type="button" className="flex h-11 w-11 items-center justify-center rounded-xl text-sidebar-text hover:bg-sidebar-2 hover:text-white" onClick={() => setOpen(false)}>
              <MorphIcon on={open} from="menu" to="close" />
              <span className="sr-only">Close menu</span>
            </button>
          </div>
          <Nav role={role} onNavigate={() => setOpen(false)} />
        </nav>
      </div>

      <main id="main" className={`min-w-0 flex-1 ${fill ? 'flex min-h-0 flex-col' : ''}`}>
        {/* One centred column for every dashboard page, so titles and cards line up page to page. */}
        <div className={`mx-auto w-full max-w-[60rem] px-[clamp(1rem,4vw,2.5rem)] ${fill ? 'flex min-h-0 flex-1 flex-col py-[clamp(1rem,3vw,2rem)]' : 'py-[clamp(1.25rem,4vw,2.75rem)]'}`}>
          <AnimatedOutlet className={fill ? 'flex min-h-0 flex-1 flex-col' : ''} fallback={<PageSkeleton />} />
        </div>
      </main>
    </div>
  );
}
