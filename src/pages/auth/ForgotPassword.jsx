import { useState } from 'react';
import { Link } from 'react-router';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { Alert, BusyLabel, Field } from '../../components/ui';
import AuthCard from './AuthCard';
import { authMessage } from './authErrors';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim(), { url: `${window.location.origin}/login` });
      setSent(true);
    } catch (err) {
      // Do not reveal whether an account exists.
      if (err.code === 'auth/user-not-found') setSent(true);
      else setError(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Reset your password" subtitle="We will email you a link to choose a new password." footer={<Link to="/login" className="link">Back to log in</Link>}>
      {sent ? (
        <Alert kind="success">If an account exists for {email}, a reset link is on its way. Check your inbox and spam folder.</Alert>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={submit}>
          {error && <Alert>{error}</Alert>}
          <Field label="Email" id="email">
            <input id="email" type="email" autoComplete="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <button type="submit" className="btn-primary w-full" disabled={busy}><BusyLabel busy={busy} busyText="Sending…">Send reset link</BusyLabel></button>
        </form>
      )}
    </AuthCard>
  );
}
