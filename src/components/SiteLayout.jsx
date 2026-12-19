import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { useAuth, homeFor } from '../auth/AuthProvider';
import { Logo, PageSpinner } from './ui';

export default function SiteLayout() {
  const { firebaseUser, account, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const navCls = ({ isActive }) => `text-[15px] font-medium ${isActive ? 'text-brand' : 'text-ink-2 hover:text-ink'}`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-white">
        <nav aria-label="Main" className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4">
          <Link to="/" aria-label="InfluencerHub home"><Logo /></Link>
          <button type="button" className="btn-ghost ml-auto px-3 md:hidden" aria-expanded={open} aria-controls="main-menu" onClick={() => setOpen((o) => !o)}>
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            <span className="sr-only">Menu</span>
          </button>
          <div id="main-menu" className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-4 md:flex md:w-auto md:flex-1 md:flex-row md:items-center`}>
            <div className="flex flex-col gap-4 md:flex-1 md:flex-row md:gap-6">
              <NavLink to="/creators" className={navCls}>Browse creators</NavLink>
              <Link to="/#how" className="text-[15px] font-medium text-ink-2 hover:text-ink">How it works</Link>
              <Link to="/signup?role=creator" className="text-[15px] font-medium text-ink-2 hover:text-ink">For creators</Link>
              <NavLink to="/pricing" className={navCls}>Pricing</NavLink>
            </div>
            <div className="flex gap-3">
              {firebaseUser ? (
                <>
                  <Link to={homeFor(account)} className="btn-dark">Dashboard</Link>
                  <button type="button" className="btn-ghost" onClick={signOut}>Log out</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn-ghost">Log in</Link>
                  <Link to="/signup" className="btn-dark">Sign up</Link>
                </>
              )}
            </div>
          </div>
        </nav>
      </header>
      <main className="flex-1"><Suspense fallback={<PageSpinner />}><Outlet /></Suspense></main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-6 px-6 py-8 text-sm text-muted">
          <span>© {new Date().getFullYear()} InfluencerHub</span>
          <div className="flex flex-wrap gap-5">
            <Link to="/terms" className="hover:text-ink">Terms</Link>
            <Link to="/privacy" className="hover:text-ink">Privacy</Link>
            <Link to="/refund-policy" className="hover:text-ink">Refund policy</Link>
            <a href="mailto:hello@influencerhub.example" className="hover:text-ink">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
