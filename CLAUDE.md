# InfluencerHub client

React 19 + Vite + Tailwind CSS v4 (JavaScript, no TypeScript). The API is `influencerhub-server`.

- Routing: `react-router` data router in `src/App.jsx`. Guards in `src/auth/guards.jsx` (`RequireAuth role=…`, `GuestOnly`).
- Auth: Firebase Auth (email/password + Google) in `src/lib/firebase.js`. `AuthProvider` holds the Firebase user and the API account from `GET /api/me` (role, profile). Email/password users must verify email before using dashboards.
- Data: TanStack Query. Call the API only through `api()` in `src/lib/api.js`; it adds the Firebase ID token.
- Uploads: `uploadMedia()` in `src/lib/upload.js` gets a signature from the API and posts straight to Cloudinary.
- Styling: theme tokens and `btn-*`, `card`, `input`, `label`, `chip` utilities in `src/index.css` (declared with `@utility`, not `@layer components`). Match the approved designs: Inter body, Space Grotesk headings, brand #5B3DF5, ink #14151A, sun #FFB547.
- Orders: status labels in `src/lib/orders.jsx`; `OrderDetail` serves brand, creator and admin via `side`. Chat is `ChatPanel` (polls every 5s).
- Social accounts: `ConnectedAccounts` (in EditProfile's socials section) connects YouTube (Google login when `youtubeLogin` is on, else a code in the channel description), Instagram, Facebook Page and TikTok through `/api/social`. There are no typed-in accounts. Brands see connected accounts through `SocialReports` (platform and numbers in a report pop-up); the API never sends them an account name, handle or link.
- Prices are whole BDT; format with `formatBDT`. Option lists live in `src/lib/format.js` and must match the server's `constants.js`.
- Keep it accessible: real buttons and labels, 44px touch targets.
- `npm run dev` (proxies /api to :5000), `npm run build`, `npm run lint`.
