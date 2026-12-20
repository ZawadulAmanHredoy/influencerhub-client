import { lazy, Suspense } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { useCreatorData } from '../pages/creator/useCreatorData';
import DashboardLayout from './DashboardLayout';
import NotificationBell from './NotificationBell';
import { AnimatedOutlet } from './motion';
import { Icon } from './icons';
import { Logo, PageSkeleton, PageSpinner } from './ui';

const Onboarding = lazy(() => import('../pages/creator/Onboarding'));

/** Still setting up: not yet submitted for review. A profile that was live once keeps its dashboard (it may have orders). */
const isSettingUp = (p) => Boolean(p) && !p.approvedAt && (p.status === 'draft' || p.status === 'rejected');

/**
 * The creator area. Until the profile is set up and submitted there is no sidebar: just the setup flow,
 * plan and billing, and log out. After that, the normal dashboard.
 */
export default function CreatorShell() {
  const { data, isPending } = useCreatorData();
  if (isPending) return <PageSpinner />;
  // If the profile can't be loaded, the dashboard pages show their own error and retry.
  return isSettingUp(data?.profile) ? <SetupLayout /> : <DashboardLayout role="creator" />;
}

function SetupLayout() {
  const { signOut } = useAuth();
  const { pathname } = useLocation();
  const path = pathname.replace(/\/$/, '');
  const billing = path === '/creator/billing';
  // Dashboard links (an old bookmark, a notification) come back to the setup flow.
  if (path !== '/creator' && !billing) return <Navigate to="/creator" replace />;
  const link = 'inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-sidebar-text transition hover:bg-sidebar-2 hover:text-white';

  return (
    <div className="min-h-dvh bg-canvas">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-3 focus:shadow-pop">Skip to content</a>
      <header className="on-dark sticky top-0 z-30 bg-sidebar text-white">
        <div className="mx-auto flex min-h-16 w-full max-w-[60rem] items-center gap-1 px-[clamp(0.75rem,3vw,2.5rem)]">
          <Link to="/" aria-label="InfluencerHub home" className="mr-auto flex items-center rounded-xl"><Logo dark /></Link>
          <Link to={billing ? '/creator' : '/creator/billing'} className={link}>
            <Icon name={billing ? 'arrowLeft' : 'receipt'} className="h-5 w-5" />
            <span className="max-sm:sr-only">{billing ? 'Back to setup' : 'Plan and pricing'}</span>
          </Link>
          <NotificationBell dark />
          <button type="button" onClick={signOut} className={link}>
            <Icon name="logout" className="h-5 w-5" />
            <span className="max-sm:sr-only">Log out</span>
          </button>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[48rem] px-[clamp(1rem,4vw,2rem)] py-[clamp(1.25rem,4vw,2.5rem)]">
        {billing ? <AnimatedOutlet fallback={<PageSkeleton />} /> : <Suspense fallback={<PageSkeleton shape="form" />}><Onboarding /></Suspense>}
      </main>
    </div>
  );
}
