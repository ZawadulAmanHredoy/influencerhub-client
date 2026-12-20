/*
  The photo slideshows, one list per spot. Every photo is in public/images as
  name-<small>.avif, name-<large>.avif and name-<small>.webp (the WebP is for the few browsers
  without AVIF). Photos keep their own shape; `pos` is the object-position that keeps the person in
  frame when a spot crops them. The photos are from Unsplash, supplied by the project owner; see
  CREDITS.md.
*/

/** Landing hero (3:2): creators at work in their studios. */
export const HERO_PHOTOS = {
  widths: [640, 1100],
  photos: [
    { name: 'hero-ringlight-desk', pos: '50% 45%' }, // a creator at a desk with ring lights and a content calendar
    { name: 'hero-bedroom-tripod', pos: '55% 50%' }, // a creator filming herself at home on a tripod
    { name: 'hero-night-edit', pos: '72% 50%' }, // a creator working late beside a ring light
    { name: 'hero-desk-overhead', pos: '50% 50%' }, // an editing desk seen from above, a video on screen
  ],
};

/** Top of "How hiring works" (16:9, 21:9 on wider screens): the brand side, business owners and teams. */
export const BRAND_PHOTOS = {
  widths: [640, 1200],
  photos: [
    { name: 'brand-home-office', pos: '62% 42%' }, // a business owner smiling at a laptop
    { name: 'brand-team-table', pos: '50% 60%' }, // a small team planning around a table
    { name: 'brand-meeting-room', pos: '50% 50%' }, // a team meeting with laptops open
    { name: 'brand-team-talk', pos: '45% 45%' }, // someone presenting to the team
    { name: 'brand-team-notes', pos: '50% 50%' }, // notes and laptops on a long table
    { name: 'brand-open-office', pos: '60% 55%' }, // colleagues working together in an open office
    { name: 'brand-glass-office', pos: '50% 50%' }, // a team at work behind glass
  ],
};

/** "Are you a creator?" band (4:3): creators talking to their camera at home. */
export const CREATOR_PHOTOS = {
  widths: [480, 800],
  photos: [
    { name: 'creator-waving', pos: '50% 50%' }, // a creator waving to a camera on a tripod
    { name: 'creator-sofa-talk', pos: '52% 50%' }, // a creator talking to camera by the sofa
    { name: 'creator-bedroom-tripod', pos: '48% 50%' }, // a creator showing a product to camera
  ],
};

/** Sign-up and welcome side panel (tall), one list per role; the panel shows the chosen role's list. */
export const ROLE_PHOTOS = {
  brand: {
    widths: [1000, 1500],
    sizes: '150vh', // landscape photos fill a tall panel, so they're drawn about 1.5 times as wide as the screen is tall
    photos: [
      { name: 'signup-brand-shop', pos: '68% 50%' }, // a shop owner with a tablet beside a clothing rail
      { name: 'signup-brand-cafe', pos: '58% 50%' }, // a cafe owner going over an order with a customer
      { name: 'signup-brand-maker', pos: '45% 50%' }, // a maker at work at the bench
    ],
  },
  creator: {
    widths: [600, 1000],
    sizes: '43vw',
    photos: [
      { name: 'signup-creator-gimbal', pos: '50% 40%' }, // filming on a phone gimbal
      { name: 'signup-creator-phone', pos: '50% 50%' }, // a phone held out to camera
      { name: 'signup-creator-tripod', pos: '50% 50%' }, // a phone recording on a tripod
      { name: 'signup-creator-ringlight', pos: '50% 50%' }, // a phone in a ring light
      { name: 'signup-creator-mirror', pos: '50% 50%' }, // recording a try-on with a phone on a tripod
      { name: 'signup-creator-recording', pos: '50% 50%' }, // a phone mid-recording
      { name: 'signup-creator-sofa', pos: '50% 50%' }, // a creator setting up a shot on the sofa
      { name: 'signup-creator-neon', pos: '50% 50%' }, // filming under neon light
      { name: 'signup-creator-rig', pos: '50% 50%' }, // a camera rig on set
    ],
  },
};
