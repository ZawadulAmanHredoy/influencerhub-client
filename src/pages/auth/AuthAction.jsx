import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { applyActionCode, confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { useAuth } from '../../auth/AuthProvider';
import { Alert, BusyLabel, Field, PasswordInput, Spinner } from '../../components/ui';
import { Icon } from '../../components/icons';
import { ROLE_PHOTOS } from '../../lib/photos';
import AuthCard from './AuthCard';
import { authMessage } from './authErrors';

// What each kind of emailed link says, before and after it is used.
const COPY = {
  verifyEmail: {
    icon: 'shield', title: 'Verify your email', text: 'One click and your account is secured.', button: 'Complete verification', busy: 'Verifying…',
    doneTitle: 'Your email is verified', doneText: 'Your account is ready. Continue to finish setting it up.',
  },
  verifyAndChangeEmail: {
    icon: 'shield', title: 'Confirm your new email', text: 'Confirm that you want to sign in with this address.', button: 'Confirm email', busy: 'Confirming…',
    doneTitle: 'Your email is changed', doneText: 'Use your new address the next time you log in.',
  },
  recoverEmail: {
    icon: 'undo', title: 'Restore your email', text: 'Undo the recent change to your sign-in email.', button: 'Restore email', busy: 'Restoring…',
    doneTitle: 'Your email is restored', doneText: 'If you did not ask for the change, reset your password too.',
  },
  resetPassword: {
    icon: 'lock', title: 'Choose a new password', text: '', button: 'Save new password', busy: 'Saving…',
    doneTitle: 'Your password is changed', doneText: 'Log in with your new password.',
  },
};

const BAD_LINK = 'This link has expired or was already used. Ask for a new one and try again.';
const linkError = (err) => (['auth/invalid-action-code', 'auth/expired-action-code'].includes(err?.code) ? BAD_LINK : authMessage(err));

function Badge({ icon, done = false }) {
  return (
    <span aria-hidden="true" key={done ? 'done' : icon} className={`relative mx-auto flex h-20 w-20 animate-pop items-center justify-center rounded-full ${done ? 'bg-brand text-on-brand' : 'bg-brand-soft text-brand-fg'}`}>
      {done && <span className="absolute inset-0 animate-halo rounded-full border-2 border-brand" />}
      <Icon name={done ? 'check' : icon} className="h-9 w-9" />
    </span>
  );
}

/**
 * Where the links in Firebase's emails land (set as the "action URL" in the Firebase console), in place of
 * Firebase's own unstyled page.
 */
export default function AuthAction() {
  const [params] = useSearchParams();
  const mode = params.get('mode');
  const code = params.get('oobCode');
  const copy = COPY[mode];
  const navigate = useNavigate();
  const { firebaseUser, refresh } = useAuth();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(copy && code ? null : BAD_LINK);
  const [password, setPassword] = useState('');
  // For a password reset the link is checked first, so an old one says so before anyone types.
  const [email, setEmail] = useState(null);
  const heading = useRef(null);

  useEffect(() => {
    if (mode !== 'resetPassword' || !code) return;
    verifyPasswordResetCode(auth, code).then(setEmail).catch((err) => setError(linkError(err)));
  }, [mode, code]);

  useEffect(() => { if (done) heading.current?.focus(); }, [done]);

  async function run(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'resetPassword') await confirmPasswordReset(auth, code, password);
      else await applyActionCode(auth, code);
      setDone(true);
    } catch (err) {
      // A link pressed twice: the address is already verified, which is what was wanted.
      await auth.currentUser?.reload().catch(() => {});
      if (mode === 'verifyEmail' && auth.currentUser?.emailVerified) setDone(true);
      else setError(linkError(err));
    } finally {
      setBusy(false);
    }
  }

  async function proceed() {
    setBusy(true);
    try {
      await auth.authStateReady?.();
      if (auth.currentUser) await refresh();
    } catch {
      // The next page loads the account again and shows its own error.
    }
    navigate(auth.currentUser ? '/account' : '/login', { replace: true });
  }

  const resetting = mode === 'resetPassword';
  const checking = resetting && !email && !error;

  return (
    <AuthCard photos={ROLE_PHOTOS} photoKey="creator"
      title={<span ref={heading} tabIndex={-1} className="block text-center focus:outline-none">{done ? copy.doneTitle : copy?.title || 'Link not valid'}</span>}>
      <div key={done ? 'done' : 'ask'} className="flex animate-rise flex-col gap-5 text-center">
        <Badge icon={copy?.icon || 'alert'} done={done} />
        {done ? (
          <>
            <p className="text-muted">{copy.doneText}</p>
            <button type="button" className="btn-primary w-full" onClick={proceed} disabled={busy}>
              <BusyLabel busy={busy} busyText="Opening…">{firebaseUser && !resetting ? 'Continue' : 'Go to log in'}<Icon name="arrowRight" className="h-4 w-4" /></BusyLabel>
            </button>
          </>
        ) : checking ? (
          <p className="flex justify-center" role="status"><Spinner className="h-6 w-6" /><span className="sr-only">Checking your link</span></p>
        ) : (
          <>
            {copy?.text && <p className="text-muted">{copy.text}</p>}
            {error && <Alert>{error}</Alert>}
            {copy && code && !(resetting && !email) && (
              <form onSubmit={run} className="flex flex-col gap-4 text-left">
                {resetting && (
                  <Field label={`New password for ${email}`} id="new-password" hint="At least 8 characters.">
                    <PasswordInput id="new-password" autoComplete="new-password" required minLength={8} className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
                  </Field>
                )}
                <button type="submit" className="btn-primary w-full" disabled={busy}><BusyLabel busy={busy} busyText={copy.busy}>{copy.button}</BusyLabel></button>
              </form>
            )}
            {error && <Link to={auth.currentUser ? '/verify-email' : '/login'} className="btn-outline w-full">{auth.currentUser ? 'Back to my account' : 'Go to log in'}</Link>}
          </>
        )}
      </div>
    </AuthCard>
  );
}
