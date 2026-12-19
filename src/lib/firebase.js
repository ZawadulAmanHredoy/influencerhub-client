import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect } from 'firebase/auth';

// In production the Google sign-in popup runs on the site's own address (vercel.json forwards
// /__/auth to Firebase). Browsers that block third-party storage, like Safari, Brave and
// incognito windows, otherwise lose the login between firebaseapp.com and our site.
const authDomain = import.meta.env.PROD ? window.location.host : import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

/** Google sign-in in a popup, or a full-page redirect when the browser blocks popups. */
export async function signInWithGoogle() {
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err) {
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/web-storage-unsupported'].includes(err?.code)) {
      return signInWithRedirect(auth, googleProvider);
    }
    throw err;
  }
}
