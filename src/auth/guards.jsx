import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthProvider';
import { PageSpinner } from '../components/ui';

/** Signed in, email verified for email/password accounts, role chosen if required. */
export function RequireAuth({ role, allowNoRole = false }) {
  const { firebaseUser, loading, account, error } = useAuth();
  const location = useLocation();

  if (loading) return <PageSpinner />;
  if (!firebaseUser) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (error) return <div className="mx-auto max-w-lg p-8 text-center text-muted">Could not reach the server. Please try again in a moment.</div>;
  if (!firebaseUser.emailVerified) return <Navigate to="/verify-email" replace />;
  if (!account?.role && !allowNoRole) return <Navigate to="/welcome" replace />;
  if (role && account?.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}

/** Pages for signed-out visitors (login, sign up). */
export function GuestOnly() {
  const { firebaseUser, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageSpinner />;
  if (firebaseUser) return <Navigate to={location.state?.from || '/account'} replace />;
  return <Outlet />;
}
