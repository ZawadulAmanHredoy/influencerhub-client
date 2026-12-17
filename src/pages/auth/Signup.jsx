import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { createUserWithEmailAndPassword, sendEmailVerification, signInWithPopup, updateProfile } from 'firebase/auth';
import { auth, googleProvider } from '../../lib/firebase';
import { Alert, Field, Spinner } from '../../components/ui';
import AuthCard, { GoogleButton, Divider } from './AuthCard';
import { authMessage } from './authErrors';

export const ROLE_KEY = 'ih.intendedRole';

export default function Signup() {
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get('role') === 'creator' ? 'creator' : 'brand');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function run(fn) {
    setBusy(true);
    setError(null);
    sessionStorage.setItem(ROLE_KEY, role);
    try {
      await fn();
    } catch (err) {
      setError(authMessage(err));
      setBusy(false);
    }
  }

  async function emailSignup() {
    if (password.length < 8) throw { code: 'auth/weak-password' };
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });
    await sendEmailVerification(cred.user, { url: `${window.location.origin}/welcome` });
  }

  const roleBtn = (value, title, text) => (
    <label className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-4 ${role === value ? 'border-brand bg-brand-soft' : 'border-line'}`}>
      <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} className="sr-only" />
      <span className="font-semibold">{title}</span>
      <span className="text-sm text-muted">{text}</span>
    </label>
  );

  return (
    <AuthCard
      title="Create your account"
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-brand">Log in</Link></>}
    >
      <fieldset className="mb-6">
        <legend className="label">I want to</legend>
        <div className="grid grid-cols-2 gap-3">
          {roleBtn('brand', 'Hire creators', 'For brands and businesses')}
          {roleBtn('creator', 'Get hired', 'For influencers and creators')}
        </div>
      </fieldset>
      <GoogleButton disabled={busy} onClick={() => run(() => signInWithPopup(auth, googleProvider))}>Sign up with Google</GoogleButton>
      <Divider />
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); run(emailSignup); }}>
        {error && <Alert>{error}</Alert>}
        <Field label={role === 'brand' ? 'Your name' : 'Full name'} id="name">
          <input id="name" autoComplete="name" required maxLength={120} className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email" id="email">
          <input id="email" type="email" autoComplete="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" id="password" hint="At least 8 characters.">
          <input id="password" type="password" autoComplete="new-password" required minLength={8} className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <button type="submit" className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'Create account'}</button>
        <p className="text-center text-xs text-muted">By signing up you agree to our <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy policy</Link>.</p>
      </form>
    </AuthCard>
  );
}
