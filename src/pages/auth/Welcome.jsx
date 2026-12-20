import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useAuth, homeFor } from '../../auth/AuthProvider';
import { api } from '../../lib/api';
import { Alert, BusyLabel } from '../../components/ui';
import AuthCard, { ChoiceCard } from './AuthCard';
import { ROLE_PHOTOS } from '../../lib/photos';
import { clearPendingRole, readPendingRole } from '../../lib/pendingRole';

/** One-time choice of account type, right after the first sign-in. */
export default function Welcome() {
  const { account, setSession } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState(readPendingRole()?.role || 'brand');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (account?.role) return <Navigate to={homeFor(account)} replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = await api('/me/role', { method: 'POST', body: { role } });
      clearPendingRole();
      setSession(data);
      navigate(homeFor(data.user), { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const option = (value, title, text) => (
    <ChoiceCard name="role" value={value} checked={role === value} onChange={() => setRole(value)} title={title}>{text}</ChoiceCard>
  );

  return (
    <AuthCard photos={ROLE_PHOTOS} photoKey={role} title={`Welcome${account?.name ? `, ${account.name.split(' ')[0]}` : ''}`} subtitle="How will you use InfluencerHub? You can't change this later.">
      <form onSubmit={submit} className="flex flex-col gap-3">
        {error && <Alert>{error}</Alert>}
        {option('brand', 'I want to hire creators', 'Find creators, order content, and pay safely.')}
        {option('creator', "I'm a creator", 'Show your work, set your prices, and get paid.')}
        <button type="submit" className="btn-primary mt-2 w-full" disabled={busy}><BusyLabel busy={busy} busyText="Saving…">Continue</BusyLabel></button>
      </form>
    </AuthCard>
  );
}
