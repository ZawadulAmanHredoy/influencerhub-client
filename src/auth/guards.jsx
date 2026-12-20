import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth, homeFor } from './AuthProvider';
import { PageSpinner, Spinner } from '../components/ui';
import { AnimatedOutlet } from '../components/motion';

/** Signed in, email verified for email/password accounts, role chosen if required. */
export function RequireAuth({ role, allowNoRole = false }) {
  const { firebaseUser, loading, account, error } = useAuth();
  const location = useLocation();

  if (loading) return <PageSpinner />;
  if (!firebaseUser) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (error) return <ServerError />;
  if (!firebaseUser.emailVerified) return <Navigate to="/verify-email" replace />;
  if (!account?.role && !allowNoRole) return <Navigate to="/welcome" replace />;
  // Someone on another role's page (often a page left over from the last account that used this browser)
  // goes to their own overview, not the landing page.
  if (role && account?.role !== role) return <Navigate to={homeFor(account)} replace />;
  return <Outlet />;
}

/** The account couldn't be loaded: offer a retry and a way out instead of a dead end. */
function ServerError() {
  const { refresh, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  async function retry() {
    setBusy(true);
    try { await refresh(); } finally { setBusy(false); }
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-[clamp(1rem,4vw,2rem)]">
      <div role="alert" className="card flex w-full max-w-[28rem] flex-col items-center gap-3 p-[clamp(1.5rem,5vw,2rem)] text-center">
        <h1 className="text-h2 font-bold">Could not reach the server</h1>
        <p className="text-muted">Check your connection and try again.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="btn-primary" onClick={retry} disabled={busy}>{busy ? <><Spinner className="h-4 w-4" />Trying again…</> : 'Try again'}</button>
          <button type="button" className="btn-ghost" onClick={signOut}>Log out</button>
        </div>
      </div>
    </div>
  );
}

/** Pages for signed-out visitors (login, sign up). */
export function GuestOnly() {
  const { firebaseUser, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageSpinner />;
  if (firebaseUser) return <Navigate to={location.state?.from || '/account'} replace />;
  return <AnimatedOutlet />;
}
