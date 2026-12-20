import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useMatches, useNavigationType } from 'react-router';
import { Icon } from './icons';

/*
  Motion helpers. Rules for all of them:
  - Every effect is off (or reduced to a fade) when the visitor asks for reduced motion.
  - Pointer effects (magnetic, spotlight) only run with a fine pointer, never on touch.
  - Movement uses CSS transitions or the Web Animations API, so a new change interrupts the old one
    mid-way instead of waiting for it to finish.
*/

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const finePointer = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * Number counter: counts up to value the first time it scrolls into view, then from the old value to a
 * new one. Screen readers get the final number only.
 */
export function CountUp({ value, format = String, duration = 900, className = '' }) {
  const ref = useRef(null);
  const shown = useRef(0);
  const [display, setDisplay] = useState(() => (prefersReducedMotion() ? value : 0));
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);

  useEffect(() => {
    if (!seen || typeof value !== 'number') return undefined;
    if (prefersReducedMotion()) { shown.current = value; setDisplay(value); return undefined; }
    const from = shown.current;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 4;
      const v = Math.round(from + (value - from) * eased);
      shown.current = v;
      setDisplay(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, value, duration]);

  if (typeof value !== 'number') return <span className={className}>{value}</span>;
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      <span aria-hidden="true">{format(display)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}

/**
 * Magnetic button: the child leans a little toward the pointer while it hovers and springs back when it
 * leaves. Wrap one control (a link or button); the control itself is unchanged for keyboard users.
 */
export function Magnetic({ children, strength = 0.22, className = '' }) {
  const ref = useRef(null);
  const move = useCallback((e) => {
    const el = ref.current;
    if (!el || !finePointer() || prefersReducedMotion()) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) * strength;
    const y = (e.clientY - (r.top + r.height / 2)) * strength;
    el.style.transition = 'transform 0.15s ease-out';
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  }, [strength]);
  const leave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = 'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)';
    el.style.transform = '';
  }, []);
  return (
    <span ref={ref} onPointerMove={move} onPointerLeave={leave} className={`inline-flex will-change-transform ${className}`}>
      {children}
    </span>
  );
}

/**
 * Mouse spotlight: a soft light follows the pointer across the element. The light itself is drawn in CSS
 * by the spotlight utility (index.css) from --mx and --my, which this handler sets.
 */
export function useSpotlight() {
  return useCallback((e) => {
    if (!finePointer()) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, []);
}

/**
 * Tab indicator: one highlight that slides to whichever child matches selector (the pressed pill or the
 * current link). Returns the ref for the container and the indicator element to render inside it.
 */
export function useIndicator(selector, deps = []) {
  const ref = useRef(null);
  const [box, setBox] = useState(null);
  const measure = useCallback(() => {
    const el = ref.current;
    const active = el?.querySelector(selector);
    if (!el || !active) { setBox(null); return; }
    const a = active.getBoundingClientRect();
    const c = el.getBoundingClientRect();
    setBox({ left: a.left - c.left + el.scrollLeft, top: a.top - c.top + el.scrollTop, width: a.width, height: a.height });
  }, [selector]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(measure, [measure, ...deps]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);
  const first = useRef(true);
  useEffect(() => { if (box) first.current = false; }, [box]);
  const indicator = (className) => box && (
    <span aria-hidden="true" className={`pointer-events-none absolute ${first.current ? '' : 'transition-all duration-300 ease-out-expo motion-reduce:transition-none'} ${className}`}
      style={{ left: box.left, top: box.top, width: box.width, height: box.height }} />
  );
  return [ref, indicator];
}

/**
 * Animated sorting and filtering (FLIP): children with data-flip="key" glide from their old place to
 * their new one when the list re-orders, and new ones fade and scale in. The first render doesn't animate.
 */
export function useFlip(deps) {
  const ref = useRef(null);
  const prev = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const c = el.getBoundingClientRect();
    const kids = [...el.querySelectorAll(':scope > [data-flip]')];
    const now = new Map(kids.map((k) => {
      const r = k.getBoundingClientRect();
      return [k.dataset.flip, { x: r.left - c.left, y: r.top - c.top }];
    }));
    if (prev.current && !prefersReducedMotion()) {
      kids.forEach((k, i) => {
        const a = prev.current.get(k.dataset.flip);
        const b = now.get(k.dataset.flip);
        if (!a) {
          k.animate([{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: Math.min(i, 6) * 30, easing: EASE, fill: 'backwards' });
        } else if (a.x !== b.x || a.y !== b.y) {
          k.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: 'none' }], { duration: 480, easing: EASE });
        }
      });
    }
    prev.current = now;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/**
 * Page transitions with slide direction: a new page slides in from the right; Back (or the browser's
 * back button) brings the page in from the left. Exits are instant. Pages that fill the screen (the chat)
 * keep one key, so moving between conversations doesn't re-mount the chat. Pages that load on demand show
 * `fallback` (a skeleton) while their code downloads.
 */
export function AnimatedOutlet({ className = '', fallback = null }) {
  const { pathname } = useLocation();
  const type = useNavigationType();
  const matches = useMatches();
  const leaf = matches[matches.length - 1];
  const key = leaf?.handle?.fill ? 'fill' : pathname;
  return (
    <div key={key} className={`${type === 'POP' ? 'animate-page-back' : 'animate-page'} ${className}`}>
      <Suspense fallback={fallback}><Outlet /></Suspense>
    </div>
  );
}

/**
 * Expanding button: a round icon button that widens to show its label on hover or keyboard focus.
 * This one takes the visitor back to the top of long pages, and appears only after they scroll down.
 */
export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 1.2);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })}
      aria-hidden={!show} tabIndex={show ? 0 : -1}
      className={`group fixed right-[clamp(1rem,3vw,1.5rem)] bottom-[clamp(1rem,3vw,1.5rem)] z-30 inline-flex h-12 max-w-12 items-center gap-2 overflow-hidden rounded-full bg-brand pr-3.5 pl-3.5 text-sm font-semibold whitespace-nowrap text-on-brand shadow-pop transition-all duration-300 ease-out-expo hover:max-w-48 focus-visible:max-w-48 ${show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>
      <Icon name="arrowUp" className="h-5 w-5 transition-transform duration-300 group-hover:-translate-y-0.5" />
      <span className="opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">Back to top</span>
    </button>
  );
}

/**
 * Drag and drop for file pickers: tracks a file being dragged over the zone and hands dropped files to
 * onFiles. The zone shows its state through data-drag, which the dropzone utility styles.
 */
export function useDropZone(onFiles, disabled = false) {
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  return {
    over,
    props: {
      'data-drag': over ? 'over' : undefined,
      onDragEnter: (e) => { if (disabled || !hasFiles(e)) return; e.preventDefault(); depth.current += 1; setOver(true); },
      onDragOver: (e) => { if (disabled || !hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; },
      onDragLeave: () => { depth.current = Math.max(0, depth.current - 1); if (!depth.current) setOver(false); },
      onDrop: (e) => {
        if (disabled || !hasFiles(e)) return;
        e.preventDefault();
        depth.current = 0;
        setOver(false);
        const files = [...e.dataTransfer.files];
        if (files.length) onFiles(files);
      },
    },
  };
}

/**
 * Animated undo: removing an item hides it at once and shows a toast with Undo and a bar that empties
 * over the next few seconds. The delete is only sent when the bar runs out, when another item is removed,
 * or when the page is left. Undo puts the item straight back.
 */
export function useUndoableDelete(commit, { delay = 6000 } = {}) {
  const [pending, setPending] = useState(null);
  // Sent deletes stay hidden until the list reloads without them; a failed one comes back.
  const [gone, setGone] = useState(() => new Set());
  const pendingRef = useRef(null);
  const timer = useRef(null);
  const commitRef = useRef(commit);
  useEffect(() => { commitRef.current = commit; }, [commit]);

  const flush = useCallback(() => {
    const p = pendingRef.current;
    if (!p) return;
    clearTimeout(timer.current);
    pendingRef.current = null;
    setPending(null);
    setGone((g) => new Set(g).add(p.id));
    Promise.resolve(commitRef.current(p.id)).catch(() => {
      setGone((g) => { const n = new Set(g); n.delete(p.id); return n; });
    });
  }, []);

  const remove = useCallback((id, label) => {
    flush();
    const p = { id, label, at: Date.now() };
    pendingRef.current = p;
    setPending(p);
    timer.current = setTimeout(flush, delay);
  }, [delay, flush]);

  const undo = useCallback(() => {
    clearTimeout(timer.current);
    pendingRef.current = null;
    setPending(null);
  }, []);

  // Leaving the page keeps the removal: it was what the person asked for.
  useEffect(() => flush, [flush]);

  const toast = pending && <UndoToast key={pending.at} label={pending.label} delay={delay} onUndo={undo} />;
  const isHidden = useCallback((id) => id === pending?.id || gone.has(id), [pending, gone]);
  return { isHidden, remove, toast };
}

function UndoToast({ label, delay, onUndo }) {
  const btn = useRef(null);
  // The removed item's button is gone, so focus moves to Undo rather than falling to the page.
  useEffect(() => { btn.current?.focus({ preventScroll: true }); }, []);
  return (
    <div role="status" className="on-dark fixed inset-x-0 bottom-[clamp(1rem,3vw,1.5rem)] z-50 flex justify-center px-4">
      <div className="relative flex w-full max-w-[26rem] animate-toast items-center gap-3 overflow-hidden rounded-2xl bg-sidebar py-2 pr-2 pl-4 text-white shadow-pop">
        <Icon name="checkCircle" className="h-5 w-5 text-sidebar-muted" />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{label}</span>
        <button ref={btn} type="button" onClick={onUndo} className="group inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-white transition hover:bg-sidebar-2 motion-safe:active:scale-95">
          <Icon name="undo" className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-45" />Undo
        </button>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-white/70" style={{ animation: `shrink-x ${delay}ms linear both` }} />
      </div>
    </div>
  );
}

/** A list or grid whose children (each with data-flip="id") glide to new places when order or filter changes. */
export function FlipGroup({ as: Tag = 'div', flipKey, className = '', children, ...rest }) {
  const ref = useFlip([flipKey]);
  return <Tag ref={ref} className={className} {...rest}>{children}</Tag>;
}
