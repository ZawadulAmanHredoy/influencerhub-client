import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from './motion';

const FADE_MS = 800;

/** The <picture> for one photo: AVIF at two widths, WebP for browsers without AVIF. */
function Photo({ name, widths, sizes, pos, eager, onLoad, className, style }) {
  const [small, large] = widths;
  return (
    <picture>
      <source type="image/avif" srcSet={`/images/${name}-${small}.avif ${small}w, /images/${name}-${large}.avif ${large}w`} sizes={sizes} />
      <img src={`/images/${name}-${small}.webp`} alt="" decoding="async" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined}
        onLoad={onLoad} style={{ objectPosition: pos, ...style }} className={`absolute inset-0 h-full w-full object-cover ${className}`} />
    </picture>
  );
}

/**
 * An auto-advancing photo slideshow that fills its parent (the parent sets the shape and is position: relative).
 *
 * The next photo fades in over the current one while the current one stays put, so the picture never dips
 * through the background; the shown photo also eases from a slight zoom to rest. Photos load as they're
 * about to be shown, and the show waits for a photo to load before moving to it.
 *
 * It pauses on hover, while a dot has focus, off screen, in a background tab and when `active` is false. With reduced motion it doesn't advance by itself and doesn't zoom; the dots
 * still change the photo. On touch screens a sideways swipe moves between photos.
 *
 * set: { widths, photos: [{ name, pos }], sizes? } from lib/photos.js. dotsClassName places the dots.
 */
export default function Slideshow({ set, sizes = set.sizes, interval = 3500, active = true, eager = false, label = 'Photos', dotsClassName = 'absolute inset-x-0 bottom-3 flex justify-center', showDots = true }) {
  const { photos, widths } = set;
  const n = photos.length;
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState(null);
  const [cycle, setCycle] = useState(0); // restarts the dot's progress bar
  const [loaded, setLoaded] = useState(() => new Set());
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
    const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  const [reduced] = useState(prefersReducedMotion);
  const frame = useRef(null);
  const swipe = useRef(null);
  const dotsRef = useRef(null);

  const next = (index + 1) % n;
  const playing = n > 1 && active && !reduced && !hover && !focused && onScreen && tabVisible;
  const ready = loaded.has(next);

  function go(to) {
    const t = ((to % n) + n) % n;
    if (t === index) return;
    setPrev(index);
    setIndex(t);
    setCycle((c) => c + 1);
  }

  // Advance when the time is up and the next photo has loaded.
  useEffect(() => {
    if (!playing || !ready) return undefined;
    const t = setTimeout(() => go(index + 1), interval);
    return () => clearTimeout(t);
  }); // re-armed on every render; the timer only runs while nothing has changed

  // The photo underneath is let go once the new one has faded in.
  useEffect(() => {
    if (prev === null) return undefined;
    const t = setTimeout(() => setPrev(null), FADE_MS + 100);
    return () => clearTimeout(t);
  }, [prev, index]);

  useEffect(() => {
    const el = frame.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Only the shown photo, the next one and any already seen are in the page.
  const mounted = (i) => i === index || i === next || i === prev || loaded.has(i);
  const markLoaded = (i) => setLoaded((s) => (s.has(i) ? s : new Set(s).add(i)));
  const finePointer = typeof window !== 'undefined' && window.matchMedia?.('(hover: hover)').matches;

  function onKeyDown(e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const to = (index + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
    go(to);
    dotsRef.current?.querySelectorAll('[data-dot]')[to]?.focus();
  }

  return (
    <>
      <div ref={frame} aria-hidden="true" className="absolute inset-0 isolate touch-pan-y"
        onPointerEnter={(e) => finePointer && e.pointerType === 'mouse' && setHover(true)}
        onPointerLeave={() => setHover(false)}
        onPointerDown={(e) => { if (e.pointerType !== 'mouse') swipe.current = e.clientX; }}
        onPointerUp={(e) => {
          if (swipe.current === null) return;
          const dx = e.clientX - swipe.current;
          swipe.current = null;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        }}
        onPointerCancel={() => { swipe.current = null; }}>
        {photos.map((p, i) => {
          if (!mounted(i)) return null;
          const shown = i === index;
          const under = i === prev;
          // Shown: on top, fading in, easing out of a slight zoom. Under: the previous photo, held still and
          // fully opaque until the new one covers it. Others: hidden at once, ready at the zoomed start.
          const style = reduced
            ? { opacity: shown ? 1 : under ? 1 : 0, zIndex: shown ? 2 : under ? 1 : 0, transition: shown ? 'opacity 300ms ease' : 'none' }
            : {
                opacity: shown || under ? 1 : 0,
                zIndex: shown ? 2 : under ? 1 : 0,
                transform: shown || under ? 'scale(1)' : 'scale(1.04)',
                transition: shown ? `opacity ${FADE_MS}ms cubic-bezier(0.4, 0, 0.2, 1), transform ${interval + FADE_MS}ms cubic-bezier(0.25, 0.6, 0.3, 1)` : 'none',
              };
          return <Photo key={p.name} {...p} widths={widths} sizes={sizes} eager={eager && i === 0} onLoad={() => markLoaded(i)} style={style} className="will-change-[opacity,transform]" />;
        })}
      </div>

      {showDots && n > 1 && (
        <div className={`pointer-events-none z-10 ${dotsClassName}`}>
          <div ref={dotsRef} role="group" aria-label={label} onKeyDown={onKeyDown}
            onFocus={() => setFocused(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
            className="pointer-events-auto inline-flex items-center drop-shadow-[0_1px_3px_rgb(0_0_0/0.6)]">
            {photos.map((p, i) => (
              <button key={p.name} type="button" data-dot tabIndex={i === index ? 0 : -1} onClick={() => go(i)}
                aria-label={`Photo ${i + 1} of ${n}`} aria-current={i === index ? 'true' : undefined}
                className="group flex h-7 items-center px-[0.3125rem] focus-visible:outline-none">
                <span className={`relative block h-1.5 overflow-hidden rounded-full transition-[width,background-color] duration-500 ease-out-expo group-focus-visible:ring-2 group-focus-visible:ring-white group-focus-visible:ring-offset-1 group-focus-visible:ring-offset-transparent ${i === index ? 'w-6 bg-white/45' : 'w-1.5 bg-white/75 group-hover:bg-white'}`}>
                  {i === index && (
                    <span key={cycle} className="absolute inset-0 origin-left rounded-full bg-white"
                      style={reduced ? undefined : { animation: `fill-x ${interval}ms linear both`, animationPlayState: playing && ready ? 'running' : 'paused' }} />
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
