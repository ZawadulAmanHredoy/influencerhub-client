const MESSAGES = {
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/user-not-found': 'Email or password is incorrect.',
  'auth/email-already-in-use': 'An account with this email already exists. Try logging in.',
  'auth/weak-password': 'Use at least 8 characters for your password.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/popup-closed-by-user': null,
  'auth/cancelled-popup-request': null,
  'auth/network-request-failed': 'Network problem. Check your connection and try again.',
};

/** Returns a friendly message, or null when the error needs no message. */
export function authMessage(err) {
  if (err?.code in MESSAGES) return MESSAGES[err.code];
  return err?.message || 'Something went wrong. Please try again.';
}
