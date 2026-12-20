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

## Deploy

Set `VITE_API_URL` to the API origin, add the site's domain to Firebase Auth's authorized domains, and serve `dist/` with a fallback to `index.html`.
# influencer-ui
