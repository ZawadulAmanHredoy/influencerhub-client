import { auth } from './firebase';

const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// A read that hasn't answered after this long is given up, so a page can show its error and Try again
// instead of loading for ever on a bad connection. Writes (POST, PATCH, PUT, DELETE) are never cut off:
// aborting one half-way could leave it done on the server while the page says it failed, and a retry
// would then repeat it (a second payment start, a second delivery). File uploads go straight to
// Cloudinary through upload.js with a progress bar and are not affected by this either.
const READ_TIMEOUT_MS = 20000;

/** Calls the API with the current Firebase ID token attached. Network trouble becomes an ApiError with status 0. */
export async function api(path, opts = {}) {
  // Wait for Firebase to restore a signed-in session before the first request, so a page that loads straight
  // away (the creator list) never goes out without the token and comes back 401.
  await auth.authStateReady?.();
  const res = await send(path, opts, false);
  // A 401 with someone signed in usually means the token had just expired: get a fresh one and try once more.
  if (res.status === 401 && auth.currentUser) return read(await send(path, opts, true));
  return read(res);
}

async function send(path, { method = 'GET', body, query } = {}, freshToken) {
  const url = new URL(`${BASE}/api${path}`, window.location.origin);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
    });
  }
  const headers = {};
  const user = auth.currentUser;
  if (user) headers.Authorization = `Bearer ${await user.getIdToken(freshToken)}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const isRead = method.toUpperCase() === 'GET';
  const controller = isRead ? new AbortController() : null;
  const timer = isRead ? setTimeout(() => controller.abort(), READ_TIMEOUT_MS) : null;
  try {
    return await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal: controller?.signal });
  } catch (err) {
    if (err?.name === 'AbortError') throw new ApiError(0, 'This is taking too long. Check your connection and try again.');
    throw new ApiError(0, navigator.onLine === false ? 'You are offline. Check your internet connection and try again.' : 'Could not reach InfluencerHub. Check your connection and try again.');
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function read(res) {
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || 'Request failed', data.details);
  return data;
}
