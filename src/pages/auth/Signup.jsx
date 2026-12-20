import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { auth, signInWithGoogle } from '../../lib/firebase';
import { Alert, BusyLabel, Field, PasswordInput } from '../../components/ui';
import AuthCard, { ChoiceCard, GoogleButton, Divider } from './AuthCard';
import { authMessage } from './authErrors';
import { ROLE_PHOTOS } from '../../lib/photos';
import { clearPendingRole, setPendingRole } from '../../lib/pendingRole';

export default function Signup() {
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get('role') === 'creator' ? 'creator' : 'brand');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function run(fn, pending) {
    setBusy(true);
    setError(null);
    // Set before signing up: the account loads the moment Firebase has the user.
    setPendingRole({ role, ...pending });
    try {
      await fn();
    } catch (err) {
      clearPendingRole();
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
    <ChoiceCard name="role" value={value} checked={role === value} onChange={() => setRole(value)} title={title}>{text}</ChoiceCard>
  );

  return (
    <AuthCard
      photos={ROLE_PHOTOS}
      photoKey={role}
      wide
      title="Create your account"
      footer={<>Already have an account? <Link to="/login" className="link">Log in</Link></>}
    >
      <fieldset className="mb-5">
        <legend className="label">I want to</legend>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3">
          {roleBtn('brand', 'Hire creators', 'For brands and businesses')}
          {roleBtn('creator', 'Get hired', 'For influencers and creators')}
        </div>
      </fieldset>
      <GoogleButton disabled={busy} onClick={() => run(signInWithGoogle)}>Sign up with Google</GoogleButton>
      <Divider />
      <form className="flex flex-col gap-4 short:gap-3" onSubmit={(e) => { e.preventDefault(); run(emailSignup, { email: email.trim().toLowerCase(), name: name.trim() || undefined }); }}>
        {error && <Alert>{error}</Alert>}
        {/* Side by side when there is room, so the whole form fits one laptop screen. */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-4">
          <Field label={role === 'brand' ? 'Your name' : 'Full name'} id="name">
            <input id="name" autoComplete="name" required maxLength={120} className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Email" id="email">
            <input id="email" type="email" autoComplete="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
        </div>
        <Field label="Password" id="password" hint="At least 8 characters.">
          <PasswordInput id="password" autoComplete="new-password" required minLength={8} className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <button type="submit" className="btn-primary w-full" disabled={busy}><BusyLabel busy={busy} busyText="Creating your account…">Create account</BusyLabel></button>
        <p className="text-center text-xs text-muted">By signing up you agree to our <Link to="/terms" className="underline underline-offset-2 hover:text-ink">Terms</Link> and <Link to="/privacy" className="underline underline-offset-2 hover:text-ink">Privacy policy</Link>.</p>
      </form>
    </AuthCard>
  );
}
