import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { Logo } from './ui';

const MENUS = {
  creator: [
    { to: '/creator', label: 'Overview', end: true },
    { to: '/creator/profile', label: 'My profile' },
    { to: '/creator/portfolio', label: 'Portfolio' },
    { to: '/creator/packages', label: 'Packages' },
    { to: '/creator/payout', label: 'Payout details' },
  ],
  brand: [
    { to: '/brand', label: 'Overview', end: true },
    { to: '/brand/profile', label: 'Company profile' },
    { to: '/creators', label: 'Browse creators' },
  ],
  admin: [
    { to: '/admin', label: 'Creator approvals', end: true },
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
          <button type="button" className="rounded-lg p-2 md:hidden" aria-expanded={open} aria-controls="dash-menu" onClick={() => setOpen((o) => !o)}>
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            <span className="sr-only">Menu</span>
          </button>
        </div>
        <div id="dash-menu" className={`${open ? 'flex' : 'hidden'} flex-col gap-1 md:flex md:flex-1`}>
          {MENUS[role].map((m) => <NavLink key={m.to} to={m.to} end={m.end} className={linkCls} onClick={() => setOpen(false)}>{m.label}</NavLink>)}
          <div className="mt-4 border-t border-[#2A2B33] pt-4 md:mt-auto">
            <p className="truncate px-3 pb-2 text-sm text-[#9A9CA6]">{account?.email}</p>
            <button type="button" onClick={signOut} className="flex min-h-11 w-full items-center rounded-[10px] px-3 text-left text-[#C9CAD3] hover:text-white">Log out</button>
          </div>
        </div>
      </nav>
      <main className="min-w-0 flex-1 p-5 md:p-8"><Outlet /></main>
    </div>
  );
}
