import { useState } from 'react';
import { Navigate } from 'react-router';
import { sendEmailVerification } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { useAuth } from '../../auth/AuthProvider';
import { Alert, BusyLabel, PageSpinner } from '../../components/ui';
import AuthCard from './AuthCard';
import { authMessage } from './authErrors';

export default function VerifyEmail() {
  const { firebaseUser, loading, refresh, signOut } = useAuth();
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <PageSpinner />;
  if (!firebaseUser) return <Navigate to="/login" replace />;
  if (firebaseUser.emailVerified) return <Navigate to="/account" replace />;

  async function check() {
    setBusy(true);
    setMsg(null);
    try {
      await refresh();
      if (!auth.currentUser?.emailVerified) setMsg({ kind: 'warn', text: 'Not verified yet. Click the link in the email, then try again.' });
    } catch (err) {
      setMsg({ kind: 'error', text: authMessage(err) || 'Could not check right now. Please try again.' });
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    try {
      await sendEmailVerification(auth.currentUser, { url: `${window.location.origin}/welcome` });
      setMsg({ kind: 'success', text: 'Sent. Check your inbox and spam folder.' });
    } catch (err) {
      setMsg({ kind: 'error', text: authMessage(err) });
    }
  }

  return (
    <AuthCard title="Verify your email" subtitle={`We sent a link to ${firebaseUser.email}. Click it to activate your account.`}>
      <div className="flex flex-col gap-3">
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        <button type="button" className="btn-primary w-full" onClick={check} disabled={busy}><BusyLabel busy={busy} busyText="Checking…">I have verified my email</BusyLabel></button>
        <button type="button" className="btn-outline w-full" onClick={resend}>Resend email</button>
        <button type="button" className="btn-ghost w-full" onClick={signOut}>Use a different account</button>
      </div>
    </AuthCard>
  );
}
