import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useAuth, homeFor } from '../../auth/AuthProvider';
import { api } from '../../lib/api';
import { Alert, Spinner } from '../../components/ui';
import AuthCard from './AuthCard';
import { ROLE_KEY } from './Signup';

/** One-time choice of account type, right after the first sign-in. */
export default function Welcome() {
  const { account, setSession } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState(sessionStorage.getItem(ROLE_KEY) || 'brand');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (account?.role) return <Navigate to={homeFor(account)} replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = await api('/me/role', { method: 'POST', body: { role } });
      sessionStorage.removeItem(ROLE_KEY);
      setSession(data);
      navigate(homeFor(data.user), { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const option = (value, title, text) => (
    <label className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-4 ${role === value ? 'border-brand bg-brand-soft' : 'border-line'}`}>
      <span className="flex items-center gap-2 font-semibold">
        <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} className="accent-[#5B3DF5]" />
        {title}
      </span>
      <span className="pl-6 text-sm text-muted">{text}</span>
    </label>
  );

  return (
    <AuthCard title={`Welcome${account?.name ? `, ${account.name.split(' ')[0]}` : ''}`} subtitle="How will you use InfluencerHub? You can't change this later.">
      <form onSubmit={submit} className="flex flex-col gap-3">
        {error && <Alert>{error}</Alert>}
        {option('brand', 'I want to hire creators', 'Find creators, order content, and pay safely.')}
        {option('creator', "I'm a creator", 'Show your work, set your prices, and get paid.')}
        <button type="submit" className="btn-primary mt-2 w-full" disabled={busy}>{busy ? <Spinner /> : 'Continue'}</button>
      </form>
    </AuthCard>
  );
}
