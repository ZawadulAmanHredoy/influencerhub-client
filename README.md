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

Orders, messaging, payments and reviews come in phase 3.

## Deploy

Set `VITE_API_URL` to the API origin, add the site's domain to Firebase Auth's authorized domains, and serve `dist/` with a fallback to `index.html`.
