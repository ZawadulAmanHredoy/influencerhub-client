import { useState } from 'react';
import { Link } from 'react-router';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth, signInWithGoogle } from '../../lib/firebase';
import { Alert, BusyLabel, Field, PasswordInput } from '../../components/ui';
import AuthCard, { GoogleButton, Divider } from './AuthCard';
import { authMessage } from './authErrors';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function run(fn) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      // GuestOnly redirects once Firebase reports the user.
    } catch (err) {
      setError(authMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Log in"
      subtitle="Welcome back to InfluencerHub."
      footer={<>New here? <Link to="/signup" className="link">Create an account</Link></>}
    >
      <GoogleButton disabled={busy} onClick={() => run(signInWithGoogle)} />
      <Divider />
      <form className="flex flex-col gap-4 short:gap-3" onSubmit={(e) => { e.preventDefault(); run(() => signInWithEmailAndPassword(auth, email.trim(), password)); }}>
        {error && <Alert>{error}</Alert>}
        <Field label="Email" id="email">
          <input id="email" type="email" autoComplete="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" id="password">
          <PasswordInput id="password" autoComplete="current-password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Link to="/forgot-password" className="link -mt-2 inline-flex min-h-11 items-center self-end text-sm">Forgot password?</Link>
        <button type="submit" className="btn-primary w-full" disabled={busy}><BusyLabel busy={busy} busyText="Logging in…">Log in</BusyLabel></button>
      </form>
    </AuthCard>
  );
}
