import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { Logo, PageSpinner } from './ui';
import NotificationBell from './NotificationBell';

const MENUS = {
  creator: [
    { to: '/creator', label: 'Overview', end: true },
    { to: '/creator/work', label: 'Find work' },
    { to: '/creator/proposals', label: 'My proposals' },
    { to: '/creator/orders', label: 'Orders' },
    { to: '/creator/messages', label: 'Messages' },
    { to: '/creator/profile', label: 'My profile' },
    { to: '/creator/portfolio', label: 'Portfolio' },
    { to: '/creator/packages', label: 'Packages' },
    { to: '/creator/earnings', label: 'Earnings' },
    { to: '/creator/payout', label: 'Payout details' },
    { to: '/creator/billing', label: 'Plan and billing' },
  ],
  brand: [
    { to: '/brand', label: 'Overview', end: true },
    { to: '/brand/hire-posts', label: 'Hire posts' },
    { to: '/creators', label: 'Find creators' },
    { to: '/brand/orders', label: 'Orders' },
    { to: '/brand/messages', label: 'Messages' },
    { to: '/brand/profile', label: 'Company profile' },
    { to: '/brand/billing', label: 'Plan and billing' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin/creators', label: 'Creator approvals' },
    { to: '/admin/orders', label: 'Orders and disputes' },
    { to: '/admin/hire-posts', label: 'Hire posts' },
    { to: '/admin/flagged', label: 'Flagged accounts' },
    { to: '/admin/payouts', label: 'Payouts' },
    { to: '/admin/settings', label: 'Settings' },
  ],
};

export default function DashboardLayout({ role }) {
  const { signOut, account } = useAuth();
  const [open, setOpen] = useState(false);
  const linkCls = ({ isActive }) =>
    `flex min-h-11 items-center rounded-[10px] px-3 ${isActive ? 'bg-[#2A2B33] font-semibold text-white' : 'text-[#C9CAD3] hover:text-white'}`;

  return (
    <div className="flex min-h-screen flex-col bg-soft md:flex-row">
      <nav aria-label="Dashboard" className="flex flex-col gap-1 bg-ink px-4 py-5 text-white md:w-64 md:shrink-0 md:py-6">
        <div className="flex items-center justify-between px-3 pb-3 md:pb-5">
          <Link to="/" aria-label="InfluencerHub home"><Logo dark /></Link>
          <div className="flex items-center gap-1">
          <NotificationBell dark />
          <button type="button" className="rounded-lg p-2 md:hidden" aria-expanded={open} aria-controls="dash-menu" onClick={() => setOpen((o) => !o)}>
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            <span className="sr-only">Menu</span>
          </button>
          </div>
        </div>
        <div id="dash-menu" className={`${open ? 'flex' : 'hidden'} flex-col gap-1 md:flex md:flex-1`}>
          {MENUS[role].map((m) => <NavLink key={m.to} to={m.to} end={m.end} className={linkCls} onClick={() => setOpen(false)}>{m.label}</NavLink>)}
          <div className="mt-4 border-t border-[#2A2B33] pt-4 md:mt-auto">
            <p className="truncate px-3 pb-2 text-sm text-[#9A9CA6]">{account?.email}</p>
            <button type="button" onClick={signOut} className="flex min-h-11 w-full items-center rounded-[10px] px-3 text-left text-[#C9CAD3] hover:text-white">Log out</button>
          </div>
        </div>
      </nav>
      <main className="min-w-0 flex-1 p-5 md:p-8"><Suspense fallback={<PageSpinner />}><Outlet /></Suspense></main>
    </div>
  );
}
