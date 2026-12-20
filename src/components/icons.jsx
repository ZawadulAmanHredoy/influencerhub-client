import {
  TbAdjustmentsHorizontal, TbAlertCircle, TbEye, TbEyeOff, TbArrowsMove, TbMinus, TbPlus, TbPencil, TbAlertTriangle, TbArrowBackUp, TbArrowLeft, TbArrowRight, TbArrowUp,
  TbBell, TbBuildingBank, TbBuildingStore, TbCash, TbCheck, TbChevronDown, TbChevronLeft, TbChevronRight,
  TbCircleCheck, TbClipboardList, TbClock, TbCloudUpload, TbCreditCard, TbDownload, TbExternalLink, TbFile,
  TbGripVertical, TbInfoCircle, TbLayoutGrid, TbLoader2, TbLock, TbLockOpen, TbLogout, TbMenu2, TbMessageCircle,
  TbMoon, TbMusic, TbPackage, TbPhoto, TbPhotoPlus, TbPlayerPlayFilled, TbSearch,
  TbSend, TbSettings, TbShieldCheck, TbSmartHome, TbSparkles, TbSpeakerphone, TbStarFilled, TbSun, TbTag,
  TbUpload, TbUser, TbUsers, TbVideo, TbWallet, TbX, TbBriefcase, TbFileText, TbReceipt, TbFlag, TbCalendar, TbMapPin, TbTrash, TbHeart, TbWorld,
} from 'react-icons/tb';
import { SiFacebook, SiInstagram, SiTiktok, SiVisa, SiYoutube } from 'react-icons/si';

/**
 * One icon set for the whole app: Tabler Icons (MIT) through react-icons, 24px grid, round joins.
 * Use <Icon name="…"> instead of text symbols (★ ← → ✓) so icons share one weight and screen readers skip them.
 * Brand marks (platforms, cards) come from Simple Icons (CC0) through react-icons/si.
 */
const ICONS = {
  arrowLeft: TbArrowLeft,
  arrowRight: TbArrowRight,
  arrowUp: TbArrowUp,
  chevronRight: TbChevronRight,
  chevronLeft: TbChevronLeft,
  chevronDown: TbChevronDown,
  check: TbCheck,
  checkCircle: TbCircleCheck,
  lock: TbLock,
  unlock: TbLockOpen,
  tag: TbTag,
  shield: TbShieldCheck,
  wallet: TbWallet,
  returned: TbArrowBackUp,
  undo: TbArrowBackUp,
  chat: TbMessageCircle,
  bell: TbBell,
  clock: TbClock,
  alert: TbAlertTriangle,
  error: TbAlertCircle,
  info: TbInfoCircle,
  box: TbPackage,
  upload: TbUpload,
  cloudUpload: TbCloudUpload,
  photoPlus: TbPhotoPlus,
  search: TbSearch,
  user: TbUser,
  users: TbUsers,
  external: TbExternalLink,
  close: TbX,
  eye: TbEye,
  eyeOff: TbEyeOff,
  move: TbArrowsMove,
  minus: TbMinus,
  plus: TbPlus,
  edit: TbPencil,
  play: TbPlayerPlayFilled,
  download: TbDownload,
  file: TbFile,
  music: TbMusic,
  image: TbPhoto,
  video: TbVideo,
  home: TbSmartHome,
  orders: TbClipboardList,
  grid: TbLayoutGrid,
  bank: TbBuildingBank,
  building: TbBuildingStore,
  money: TbCash,
  card: TbCreditCard,
  gear: TbSettings,
  logout: TbLogout,
  menu: TbMenu2,
  sun: TbSun,
  moon: TbMoon,
  filter: TbAdjustmentsHorizontal,
  send: TbSend,
  star: TbStarFilled,
  grip: TbGripVertical,
  sparkles: TbSparkles,
  megaphone: TbSpeakerphone,
  spinner: TbLoader2,
  briefcase: TbBriefcase,
  proposal: TbFileText,
  receipt: TbReceipt,
  flag: TbFlag,
  calendar: TbCalendar,
  pin: TbMapPin,
  trash: TbTrash,
  heart: TbHeart,
  globe: TbWorld,
};

export function Icon({ name, className = 'h-4 w-4', label }) {
  const C = ICONS[name] || TbInfoCircle;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return <C className={`shrink-0 ${className}`} focusable="false" {...a11y} />;
}

/**
 * Icon morphing: two icons share one spot and swap with a turn and a fade, so the change reads as one
 * icon becoming the other (menu to close, moon to sun). Reduced motion keeps only the fade.
 */
export function MorphIcon({ on, from, to, className = 'h-5 w-5' }) {
  const base = 'absolute inset-0 h-full w-full transition duration-300 ease-out-expo motion-reduce:transform-none';
  return (
    <span aria-hidden="true" className={`relative inline-block shrink-0 ${className}`}>
      <Icon name={from} className={`${base} ${on ? 'scale-50 -rotate-90 opacity-0' : 'opacity-100'}`} />
      <Icon name={to} className={`${base} ${on ? 'opacity-100' : 'scale-50 rotate-90 opacity-0'}`} />
    </span>
  );
}

/** Star rating. value is a whole number from 0 to 5. */
export function Stars({ value, className = 'h-4 w-4' }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <TbStarFilled key={i} aria-hidden="true" className={`${className} ${i <= value ? 'text-brand' : 'text-line-strong/50'}`} />
      ))}
    </span>
  );
}

const PLATFORM_ICONS = { tiktok: SiTiktok, instagram: SiInstagram, youtube: SiYoutube, facebook: SiFacebook };

/** Platform brand mark in the current text colour (Simple Icons). */
export function PlatformMark({ platform, className = 'h-4 w-4', label }) {
  const C = PLATFORM_ICONS[platform];
  if (!C) return null;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return <C className={`shrink-0 ${className}`} focusable="false" {...a11y} />;
}

/*
  Payment logos in their own brand colours, on a white tile so they read on purple or white pages.
  bKash and Nagad: the logos from react-bangla-pay-icons (MIT), cropped and saved as public/payment/*.svg.
  Visa: Simple Icons (CC0) in Visa blue. Mastercard: its symbol drawn from the official geometry and colours
  (red #EB001B and yellow #F79E1B circles, orange #FF5F00 where they overlap), because Simple Icons only has
  it in one colour. The marks are trademarks of their owners and appear only to say which ways to pay are accepted.
*/

/** The Mastercard symbol: two overlapping circles, with the overlap in orange. */
function MastercardMark(props) {
  return (
    <svg viewBox="0 0 48 30" {...props}>
      <circle cx="15" cy="15" r="15" fill="#EB001B" />
      <circle cx="33" cy="15" r="15" fill="#F79E1B" />
      <path d="M24 3a15 15 0 0 1 0 24a15 15 0 0 1 0-24z" fill="#FF5F00" />
    </svg>
  );
}
const PAY = {
  bkash: { label: 'bKash', src: '/payment/bkash.svg', ratio: 264 / 126 },
  nagad: { label: 'Nagad', src: '/payment/nagad.svg', ratio: 95 / 117 },
  visa: { label: 'Visa', Mark: SiVisa, color: '#1A1F71' },
  mastercard: { label: 'Mastercard', Mark: MastercardMark },
};

export function PayLogo({ method, className = 'h-8' }) {
  const p = PAY[method];
  if (!p) return null;
  return (
    <span role="img" aria-label={p.label} title={p.label}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border border-[#E9E6EA] bg-white px-2.5 ${className}`}>
      {p.src
        ? <img src={p.src} alt="" width={Math.round(24 * p.ratio)} height="24" style={{ aspectRatio: p.ratio }} className="h-[68%] w-auto" loading="lazy" decoding="async" />
        : <p.Mark aria-hidden="true" focusable="false" className="h-[58%] w-auto" style={{ color: p.color }} />}
    </span>
  );
}

/** The row of accepted ways to pay. */
export function PayLogos({ methods = ['bkash', 'nagad', 'visa', 'mastercard'], className = 'h-8', label = 'We accept' }) {
  return (
    <span role="list" aria-label={label} className="inline-flex flex-wrap items-center gap-1.5">
      {methods.map((m) => <span role="listitem" key={m} className="inline-flex"><PayLogo method={m} className={className} /></span>)}
    </span>
  );
}
