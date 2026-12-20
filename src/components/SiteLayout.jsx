import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useAuth, homeFor } from '../auth/AuthProvider';
import { Logo, PageSkeleton } from './ui';
import { MorphIcon, PayLogos } from './icons';
import { AnimatedOutlet, BackToTop, useIndicator } from './motion';

const NAV = [
  { to: '/creators', label: 'Browse creators', nav: true },
  { to: '/pricing', label: 'Pricing', nav: true },
  { to: '/#how', label: 'How it works' },
  { to: '/signup?role=creator', label: 'For creators' },
];

export default function SiteLayout() {
  const { firebaseUser, account, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const { pathname } = useLocation();
  // One purple underline slides to the current page's link.
  const [navRef, indicator] = useIndicator('[aria-current="page"]', [pathname]);

  // The capsule lifts with a deeper shadow once the page scrolls under it, slides away while you scroll
  // down, and comes back as soon as you scroll up. Small moves (under 8px) are ignored so it doesn't flicker.
  const [scrolled, setScrolled] = useState(false);
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      if (y < 80) setAway(false);
      else if (y - last > 8) setAway(true);
      else if (last - y > 8) setAway(false);
      else return;
      last = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  // Always shown while its menu is open or while it holds keyboard focus.
  const hidden = away && !open;
  // On the landing page the capsule floats over the purple hero.
  const overHero = pathname === '/';

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open]);

  // Navbar links and buttons grow a little under the pointer (scale only, so nothing around them moves).
  // Text links have no background, on hover or when active: they turn deep purple and grow, and the current page
  // gets a thin underline (desktop) or a bar at its left (phone menu).
  const zoom = 'transition-[color,scale] duration-200 ease-out motion-safe:hover:scale-[1.06]';
  const linkCls = (active, mobile) => `relative z-10 inline-flex min-h-11 items-center rounded-full px-4 text-[0.9375rem] font-medium ${mobile ? 'transition-colors' : zoom} ${active ? `text-ink ${mobile ? 'before:absolute before:top-1/2 before:left-0 before:h-5 before:w-1 before:-translate-y-1/2 before:rounded-r-full before:bg-brand' : ''}` : 'text-ink-2 hover:text-ink'}`;
  const textBtn = `inline-flex min-h-11 items-center justify-center rounded-full px-4 font-semibold text-ink-2 hover:text-ink ${zoom}`;
  // A signed-in creator doesn't browse other creators, so their links to the list are left out.
  const isCreator = account?.role === 'creator';
  const navLinks = (mobile) => NAV.filter((n) => !(isCreator && n.to === '/creators')).map((n) => (n.nav
    ? <NavLink key={n.to} to={n.to} onClick={close} className={({ isActive }) => `${linkCls(isActive, mobile)} ${mobile ? 'w-full' : ''} ${isActive ? 'font-semibold' : ''}`}>{n.label}</NavLink>
    : <Link key={n.to} to={n.to} onClick={close} className={`${linkCls(false)} ${mobile ? 'w-full' : ''}`}>{n.label}</Link>));
  const authActions = firebaseUser ? (
    <>
      <button type="button" className={textBtn} onClick={() => { close(); signOut(); }}>Log out</button>
      <Link to={homeFor(account)} onClick={close} className="btn-primary rounded-full motion-safe:hover:scale-[1.06]">Dashboard</Link>
    </>
  ) : (
    <>
      <Link to="/login" onClick={close} className={textBtn}>Log in</Link>
      <Link to="/signup" onClick={close} className="btn-primary rounded-full motion-safe:hover:scale-[1.06]">Sign up</Link>
    </>
  );

  // The landing hero slides up under the capsule by exactly the header's measured height. A fixed guess left a
  // 1 to 4px strip of the white page showing above the purple hero, depending on the font and screen.
  const headerRef = useRef(null);
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return undefined;
    const set = () => document.documentElement.style.setProperty('--site-header-h', `${el.offsetHeight}px`);
    set();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(set) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  // No rubber-band bounce above the purple hero, which would show the white page behind it.
  useEffect(() => {
    if (!overHero) return undefined;
    document.documentElement.dataset.hero = '';
    return () => { delete document.documentElement.dataset.hero; };
  }, [overHero]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-3 focus:shadow-pop">Skip to content</a>
      {/* Capsule navbar: a rounded bar that floats inset from the edges and stays at the top while the page scrolls. */}
      <header ref={headerRef} onFocus={() => setAway(false)}
        className={`pointer-events-none sticky top-0 z-30 px-[clamp(0.75rem,3vw,1.5rem)] pt-3 transition-transform duration-300 ease-out-expo motion-reduce:transition-none ${hidden ? '-translate-y-[calc(100%+1rem)]' : 'translate-y-0'}`}>
        <div className="pointer-events-auto relative mx-auto w-full max-w-[75rem]">
          <nav aria-label="Main" className={`glass flex min-h-14 items-center gap-2 rounded-full border border-white/70 py-1.5 pr-1.5 pl-[clamp(0.75rem,2vw,1.25rem)] ring-1 ring-ink/5 transition-[box-shadow,background-color] duration-300 ${overHero && !scrolled ? '[--glass-alpha:0.86]' : ''} ${scrolled || overHero ? 'shadow-pop' : 'shadow-card'}`}>
            <Link to="/" aria-label="InfluencerHub home" onClick={close} className="mr-1 flex items-center rounded-full transition-[scale] duration-200 ease-out motion-safe:hover:scale-[1.04]"><Logo /></Link>
            <div ref={navRef} className="relative hidden flex-1 items-center justify-center gap-1 lg:flex">
              {indicator('top-auto! bottom-1.5 h-0.5! rounded-full bg-brand [clip-path:inset(0_1rem)]')}
              {navLinks(false)}
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <div className="hidden items-center gap-1.5 lg:flex">{authActions}</div>
              <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink transition motion-safe:hover:scale-[1.06] hover:border-line-strong hover:bg-surface-2 motion-safe:active:scale-95 lg:hidden" aria-expanded={open} aria-controls="main-menu" onClick={() => setOpen((o) => !o)}>
                <MorphIcon on={open} from="menu" to="close" />
                <span className="sr-only">{open ? 'Close menu' : 'Menu'}</span>
              </button>
            </div>
          </nav>
          {/* The phone menu is a second rounded panel under the capsule. It stays in the page and moves by transitions,
              so a second tap mid-way reverses it smoothly. */}
          <div id="main-menu" inert={!open} className={`absolute inset-x-0 top-full mt-2 origin-top rounded-3xl border border-line bg-surface p-2 shadow-pop transition duration-300 ease-out-expo motion-reduce:transition-opacity lg:hidden ${open ? 'translate-y-0 scale-100 opacity-100' : 'pointer-events-none -translate-y-2 scale-[0.98] opacity-0'}`}>
            <div className="flex flex-col gap-1">
              {navLinks(true)}
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-line pt-3 [&>*]:w-full">{authActions}</div>
            </div>
          </div>
        </div>
      </header>
      {/* On the landing page the hero slides up under the capsule, by the header's measured height. */}
      <main id="main" className={`flex-1 ${overHero ? '-mt-[var(--site-header-h,4.25rem)]' : 'pt-[clamp(0.5rem,2vw,1rem)]'}`}><AnimatedOutlet fallback={<PageSkeleton page />} /></main>
      <BackToTop />
      <footer className="on-dark bg-sidebar text-white">
        <div className="page flex flex-wrap items-start justify-between gap-x-12 gap-y-8 py-[clamp(2rem,5vw,3rem)]">
          <div className="flex max-w-[22rem] min-w-0 flex-[1_1_16rem] flex-col gap-3">
            <Logo dark />
            <p className="text-sm leading-relaxed text-sidebar-text">The creator marketplace for Bangladesh. Fixed prices in taka, and your payment is held until you approve the content.</p>
            <PayLogos className="mt-1 h-7" />
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-10 gap-y-6 text-sm">
            <div className="flex flex-col gap-1">
              <p className="font-semibold text-white">Marketplace</p>
              {!isCreator && <Link to="/creators" className="inline-flex min-h-11 items-center text-sidebar-text transition hover:translate-x-0.5 hover:text-white">Browse creators</Link>}
              <Link to="/signup?role=creator" className="inline-flex min-h-11 items-center text-sidebar-text transition hover:translate-x-0.5 hover:text-white">Join as a creator</Link>
              <Link to="/pricing" className="inline-flex min-h-11 items-center text-sidebar-text transition hover:translate-x-0.5 hover:text-white">Pricing</Link>
            </div>
            <div className="flex flex-col gap-1">
              <p className="font-semibold text-white">Company</p>
              <Link to="/terms" className="inline-flex min-h-11 items-center text-sidebar-text transition hover:translate-x-0.5 hover:text-white">Terms</Link>
              <Link to="/privacy" className="inline-flex min-h-11 items-center text-sidebar-text transition hover:translate-x-0.5 hover:text-white">Privacy</Link>
              <Link to="/refund-policy" className="inline-flex min-h-11 items-center text-sidebar-text transition hover:translate-x-0.5 hover:text-white">Refund policy</Link>
              <a href="mailto:hello@influencerhub.example" className="inline-flex min-h-11 items-center text-sidebar-text transition hover:translate-x-0.5 hover:text-white">Contact</a>
            </div>
          </nav>
        </div>
        <div className="page border-t border-sidebar-line py-5 text-xs text-sidebar-muted">© {new Date().getFullYear()} InfluencerHub</div>
      </footer>
    </div>
  );
}
