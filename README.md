# InfluencerHub client

React + Vite + Tailwind front end for InfluencerHub, a marketplace where brands in Bangladesh hire TikTok, Instagram, YouTube and Facebook creators.

## Run locally

```bash
cp .env.example .env   # Firebase web config is public and already filled in
npm install
npm run dev            # http://localhost:5173 (start the server on :5000 too)
```

## What's here (phase 2)

- Sign up and log in with email or Google, email verification, password reset, one-time role choice (creator or brand)
- Home, browse creators with filters (platform, category, price, followers, location, language) and sort, public creator profile
- Creator dashboard: onboarding checklist and submit for review, profile with socials, portfolio uploads (video and image, direct to Cloudinary), packages in BDT, payout details
- Brand dashboard: company profile
- Admin: creator approvals

## Phase 3 (marketplace)

- Checkout with a brief and fee breakdown, then payment (a test payment page until a real gateway is connected)
- Order pages for brands and creators: accept or decline, deliver files, request revisions, approve, open a dispute, leave a review
- Chat between brands and creators, with phone numbers and emails hidden until an order is accepted
- Notifications bell, creator earnings and payout requests
- Admin dashboard with revenue, disputes, payout queue and marketplace settings

## Deploy (Vercel)

1. Import this repo in Vercel. It detects Vite: build `npm run build`, output `dist`. `vercel.json` sends every path to `index.html`.
2. Add the environment variables from `.env.example`, and set `VITE_API_URL` to the API's address (for example `https://influencerhub-api.onrender.com`).
3. In the Firebase console, add the site's domain under Authentication › Settings › Authorized domains, or sign-in will fail.
4. On the API, set `CLIENT_ORIGIN` and `CLIENT_URL` to the site's address.
