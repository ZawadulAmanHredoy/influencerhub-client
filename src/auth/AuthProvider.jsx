import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onIdTokenChanged, signOut as fbSignOut } from 'firebase/auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { auth } from '../lib/firebase';
import { api } from '../lib/api';
import { clearPendingRole, readPendingRole } from '../lib/pendingRole';

const AuthContext = createContext(null);

/** The account from the API. A role picked on sign-up is saved first, so it is never asked for twice. */
async function loadSession() {
  const data = await api('/me');
  const pending = readPendingRole();
  if (!pending) return data;
  const sameAccount = !pending.email || pending.email === data.user.email;
  if (data.user.role || !sameAccount) {
    clearPendingRole();
    return data;
  }
  try {
    const saved = await api('/me/role', { method: 'POST', body: { role: pending.role, name: pending.name } });
    clearPendingRole();
    return saved;
  } catch {
    return data; // The welcome page asks, with this role already selected.
  }
}

export function AuthProvider({ children }) {
  const [fbUser, setFbUser] = useState(undefined); // undefined = still loading
  const qc = useQueryClient();

  useEffect(() => onIdTokenChanged(auth, (u) => setFbUser(u)), []);

  // The API account (role, profiles). Fetched once Firebase has a user.
  const session = useQuery({
    queryKey: ['me', fbUser?.uid],
    queryFn: loadSession,
    enabled: Boolean(fbUser),
    staleTime: 60_000,
  });

  const value = useMemo(() => ({
    firebaseUser: fbUser,
    loading: fbUser === undefined || (Boolean(fbUser) && session.isPending),
    error: session.error,
    account: session.data?.user ?? null,
    creatorProfile: session.data?.creatorProfile ?? null,
    brandProfile: session.data?.brandProfile ?? null,
    plan: session.data?.plan ?? null,
    setSession: (data) => qc.setQueryData(['me', fbUser?.uid], data),
    refresh: async () => {
      // Pick up a fresh email_verified claim, then reload the account.
      if (auth.currentUser) {
        await auth.currentUser.reload();
        await auth.currentUser.getIdToken(true);
      }
      return qc.invalidateQueries({ queryKey: ['me'] });
    },
    signOut: async () => {
      await fbSignOut(auth);
      clearPendingRole();
      qc.clear();
    },
  }), [fbUser, session.isPending, session.error, session.data, qc]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** Where to send a signed-in person who lands on a generic page. */
export function homeFor(account) {
  if (!account?.role) return '/welcome';
  if (account.role === 'creator') return '/creator';
  if (account.role === 'brand') return '/brand';
  return '/admin';
}
