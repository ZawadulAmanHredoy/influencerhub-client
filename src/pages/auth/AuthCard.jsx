import { Link } from 'react-router';
import { Logo, PlatformIcon } from '../../components/ui';
import { FcGoogle } from 'react-icons/fc';
import { Icon, PayLogos } from '../../components/icons';
import { useSpotlight } from '../../components/motion';
import Slideshow from '../../components/Slideshow';

// The product's promise, in the order money moves. "held" is the one that matters, so it gets the filled circle.
const POINTS = [
  { icon: 'tag', text: 'Fixed prices in taka' },
  { icon: 'lock', text: 'Payment held until you approve', held: true },
  { icon: 'shield', text: 'Creators checked by our team' },
];

/** Auth pages fit one laptop screen (1366x768) without page scroll; smaller screens scroll normally.
 *  wide: a little more room for forms that put two fields side by side (sign up).
 *  photos: slideshow sets for the side panel by key, like ROLE_PHOTOS; photoKey picks the one to show, and
 *  switching crossfades between sets. Each set is a slideshow under a purple wash, so the text stays readable,
 *  with its dots at the top right. */
export default function AuthCard({ title, subtitle, children, footer, wide = false, photos = {}, photoKey }) {
  const spot = useSpotlight();
  const keys = Object.keys(photos);
  const current = photoKey && photos[photoKey] ? photoKey : keys[0];
  return (
    // On laptops and desktops the page is exactly one screen tall and never scrolls: the photo panel is cut to
    // the screen and drops its list of promises on short windows, and if the form still can't fit, only the
    // form column scrolls. (The panel's content used to be about 690px tall, which made the whole page taller
    // than a 600px-high browser window.) Phones scroll normally.
    <div className="grid min-h-dvh bg-canvas lg:h-dvh lg:min-h-0 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
      <aside onPointerMove={spot} className="on-dark spotlight-light hidden min-h-0 flex-col justify-between gap-10 overflow-hidden bg-sidebar p-[clamp(2rem,3.5vw,3.25rem)] text-white short:gap-5 short:py-8 lg:flex">
        {keys.map((k) => (
          <div key={k} inert={k !== current || undefined}
            className={`absolute inset-0 -z-10 isolate transition-opacity duration-700 ease-out ${k === current ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
            <Slideshow set={photos[k]} active={k === current} showDots={k === current} label="Photos"
              dotsClassName="absolute top-[clamp(2rem,3.5vw,3.25rem)] right-[clamp(2rem,3.5vw,3.25rem)]" />
            {/* Purple wash: light at the top so the photo shows, deep where the text sits. */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-b from-sidebar/30 via-sidebar/80 to-sidebar" />
          </div>
        ))}
        <Link to="/" aria-label="InfluencerHub home" className="flex items-center self-start rounded-xl"><Logo dark /></Link>
        <div className="flex max-w-[30rem] flex-col gap-[clamp(1.75rem,4vh,2.75rem)] short:gap-5">
          <p className="font-display text-[clamp(2rem,1.2rem+1.9vw,3rem)] leading-[1.05] font-extrabold tracking-[-0.03em] short:text-[clamp(1.75rem,1rem+1.5vw,2.25rem)]">
            Bangladesh's creator marketplace, with payment <span className="bg-[linear-gradient(transparent_62%,rgb(255_255_255/0.18)_62%)]">held until you approve.</span>
          </p>
          <ol className="stagger flex flex-col border-y border-sidebar-line tiny:hidden">
            {POINTS.map((p) => (
              <li key={p.text} className="flex items-center gap-4 border-b border-sidebar-line py-4 last:border-0 short:py-2.5">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${p.held ? 'bg-brand text-on-brand' : 'border border-sidebar-line text-sidebar-text'}`}>
                  <Icon name={p.icon} className="h-5 w-5" />
                </span>
                <span className={p.held ? 'font-semibold text-white' : 'text-sidebar-text'}>{p.text}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ul aria-label="Platforms" className="flex items-center gap-5 text-sidebar-muted">
            {['tiktok', 'instagram', 'youtube', 'facebook'].map((p) => <li key={p} className="transition duration-200 hover:-translate-y-0.5 hover:text-white"><PlatformIcon platform={p} className="h-5 w-5" /></li>)}
          </ul>
          <PayLogos className="h-7" />
        </div>
      </aside>

      <div className="relative flex min-w-0 flex-col items-center px-[clamp(1rem,4vw,2rem)] py-[clamp(1.5rem,5vw,3rem)] lg:min-h-0 lg:overflow-y-auto lg:bg-surface lg:py-[clamp(1rem,4vh,2.5rem)] short:lg:py-4">
        {/* my-auto centres the form when there's room and lets it start at the top when the column scrolls. */}
        <div className="flex w-full flex-col items-center lg:my-auto">
        {/* On large screens the logo is in the side panel, so the form gets the height. */}
        <div className="mb-[clamp(1.5rem,5vw,2.5rem)] flex w-full max-w-[28rem] items-center lg:hidden">
          <Link to="/" className="flex items-center rounded-xl" aria-label="InfluencerHub home"><Logo /></Link>
        </div>
        <main className={`card w-full animate-rise p-[clamp(1.25rem,4vw,1.75rem)] lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none ${wide ? 'max-w-[32rem]' : 'max-w-[26rem]'}`}>
          <h1 className="font-display text-[clamp(1.75rem,1.4rem+1.2vw,2.375rem)] leading-[1.1] font-extrabold tracking-[-0.025em] short:text-[1.75rem]">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
          <div className="mt-[clamp(1.25rem,3vh,1.75rem)] short:mt-4">{children}</div>
        </main>
        {footer && <div className={`mt-3 w-full text-center text-sm text-ink-2 lg:mt-4 short:lg:mt-1 lg:text-left [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center ${wide ? 'max-w-[32rem]' : 'max-w-[26rem]'}`}>{footer}</div>}
        </div>
      </div>
    </div>
  );
}

/** A large radio choice (account type). The radio is visually hidden, so the card draws the focus ring. */
export function ChoiceCard({ name, value, checked, onChange, title, children }) {
  return (
    <label className={`relative flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-xl border px-4 py-3 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-surface ${checked ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong'}`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      <span className="flex items-center justify-between gap-2 font-semibold">{title}
        <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${checked ? 'border-accent bg-accent' : 'border-line-strong'}`}>{checked && <span className="h-2 w-2 rounded-full bg-on-accent" />}</span>
      </span>
      {children && <span className="text-sm text-muted">{children}</span>}
    </label>
  );
}

export function GoogleButton({ onClick, disabled, children = 'Continue with Google' }) {
  return (
    <button type="button" className="btn-outline w-full" onClick={onClick} disabled={disabled}>
      <FcGoogle aria-hidden="true" focusable="false" className="h-5 w-5 shrink-0" />
      {children}
    </button>
  );
}

export function Divider() {
  return (
    <div className="my-4 flex items-center gap-3 text-xs font-semibold tracking-wider text-muted uppercase short:my-3">
      <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
    </div>
  );
}
