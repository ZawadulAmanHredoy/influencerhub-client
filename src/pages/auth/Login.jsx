import { useState } from 'react';
import { Link } from 'react-router';
import { signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../../lib/firebase';
import { Alert, Field, Spinner } from '../../components/ui';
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
      footer={<>New here? <Link to="/signup" className="font-semibold text-brand">Create an account</Link></>}
    >
      <GoogleButton disabled={busy} onClick={() => run(() => signInWithPopup(auth, googleProvider))} />
      <Divider />
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); run(() => signInWithEmailAndPassword(auth, email.trim(), password)); }}>
        {error && <Alert>{error}</Alert>}
        <Field label="Email" id="email">
          <input id="email" type="email" autoComplete="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" id="password">
          <input id="password" type="password" autoComplete="current-password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Link to="/forgot-password" className="-mt-1 self-end text-sm font-semibold text-brand">Forgot password?</Link>
        <button type="submit" className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'Log in'}</button>
      </form>
    </AuthCard>
  );
}
