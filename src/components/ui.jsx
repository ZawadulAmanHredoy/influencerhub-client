import { Children, cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { PLATFORM_LABELS } from '../lib/format';
import { Icon, PlatformMark } from './icons';
import { useIndicator } from './motion';

export function Spinner({ className = 'h-5 w-5' }) {
  return <Icon name="spinner" className={`animate-spin ${className}`} />;
}

export function PageSpinner() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-brand-fg" role="status">
      <Spinner className="h-8 w-8" /><span className="sr-only">Loading</span>
    </div>
  );
}

/** Button content that keeps a readable label while busy, so the button never loses its name. */
export function BusyLabel({ busy, busyText = 'Working…', children }) {
  return busy ? <><Spinner className="h-4 w-4" />{busyText}</> : children;
}

/** Placeholder block shown while content loads, with a soft shimmer (still under reduced motion). */
export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`skeleton rounded-xl ${className}`} />;
}

const S = Skeleton;
const lines = (n, widths = ['w-11/12', 'w-4/5', 'w-2/3']) => Array.from({ length: n }, (_, i) => <S key={i} className={`h-3.5 ${widths[i % widths.length]}`} />);
const header = <div className="flex flex-col gap-3"><S className="h-9 w-[min(16rem,70%)]" /><S className="h-4 w-[min(28rem,90%)]" /></div>;
const rows = (n, h = 'h-20') => <div className="flex flex-col gap-3">{Array.from({ length: n }, (_, i) => <S key={i} className={`${h} w-full rounded-2xl`} />)}</div>;

/*
  Page-shaped loading placeholders, so a slow connection shows the outline of the page that is coming
  instead of a spinner on an empty screen. page: wrap in the public site's page width (site pages).
*/
const SHAPES = {
  // Title, a "needs you" card and a money panel side by side.
  dashboard: <>{header}<div className="grid gap-[clamp(1rem,2.5vw,1.5rem)] lg:grid-cols-[minmax(0,1.2fr)_minmax(18rem,1fr)]"><div className="card flex flex-col gap-4 p-6"><S className="h-6 w-40" />{rows(3, 'h-14')}</div><div className="on-dark flex flex-col gap-4 rounded-2xl bg-sidebar p-6"><S className="h-4 w-32" /><S className="h-12 w-48" /><S className="h-3.5 w-2/3" />{rows(2, 'h-12')}</div></div></>,
  // Title, filter pills, then rows.
  list: <>{header}<div className="flex flex-wrap gap-2">{['w-16', 'w-20', 'w-28', 'w-24'].map((w) => <S key={w} className={`h-11 ${w} rounded-full`} />)}</div>{rows(5)}</>,
  // Rows only, under filters a page already shows.
  rows: rows(5),
  // Back link and title, then the main column and a money panel.
  detail: <><div className="flex flex-col gap-3"><S className="h-4 w-24" /><S className="h-4 w-56" /><S className="h-9 w-[min(22rem,80%)]" /></div><div className="grid gap-[clamp(1rem,2.5vw,1.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)]"><div className="card flex flex-col gap-3 p-6"><S className="h-6 w-48" />{lines(4)}</div><div className="on-dark flex flex-col gap-4 rounded-2xl bg-sidebar p-6"><S className="h-4 w-24" /><S className="h-11 w-40" /><S className="h-2 w-full" /></div></div><div className="card flex flex-col gap-3 p-6"><S className="h-6 w-32" />{lines(3)}</div></>,
  // Title, then a card of labelled fields.
  form: <>{header}<div className="card flex flex-col gap-5 p-6">{Array.from({ length: 4 }, (_, i) => <div key={i} className="flex flex-col gap-2"><S className="h-4 w-28" /><S className="h-11 w-full" /></div>)}</div><S className="h-11 w-40" /></>,
  // Title, an upload card, then a grid of tall tiles.
  grid: <>{header}<div className="card h-40 p-6" /><div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-4">{Array.from({ length: 4 }, (_, i) => <S key={i} className="aspect-[9/16] w-full rounded-2xl" />)}</div></>,
  // Cover, avatar and name, then sample tiles.
  profile: <><S className="h-[clamp(9rem,22vw,14rem)] w-full rounded-3xl" /><div className="-mt-12 flex items-end gap-4 px-4"><S className="h-24 w-24 shrink-0 rounded-full ring-4 ring-canvas" /><div className="flex flex-1 flex-col gap-2 pb-2"><S className="h-8 w-[min(16rem,70%)]" /><S className="h-4 w-40" /></div></div><div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-4">{Array.from({ length: 4 }, (_, i) => <S key={i} className="aspect-[9/16] w-full rounded-2xl" />)}</div></>,
  // Conversation list and an open thread.
  chat: <div className="grid min-h-[60vh] gap-4 md:grid-cols-[minmax(15rem,20rem)_minmax(0,1fr)]"><div className="card flex flex-col gap-1 p-2">{Array.from({ length: 5 }, (_, i) => <div key={i} className="flex items-center gap-3 p-2"><S className="h-11 w-11 shrink-0 rounded-full" /><div className="flex flex-1 flex-col gap-2"><S className="h-4 w-2/3" /><S className="h-3 w-5/6" /></div></div>)}</div><div className="card hidden flex-col justify-end gap-3 p-4 md:flex">{['w-1/2 self-start', 'w-2/5 self-end', 'w-3/5 self-start', 'w-1/3 self-end'].map((c) => <S key={c} className={`h-10 rounded-2xl ${c}`} />)}<S className="mt-2 h-11 w-full" /></div></div>,
  // Brief form beside the order summary.
  checkout: <><S className="h-4 w-36" /><div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]"><div className="card flex flex-col gap-5 p-6"><S className="h-7 w-40" />{Array.from({ length: 3 }, (_, i) => <div key={i} className="flex flex-col gap-2"><S className="h-4 w-28" /><S className="h-11 w-full" /></div>)}</div><div className="card flex flex-col gap-4 p-6"><div className="flex items-center gap-3"><S className="h-12 w-12 rounded-full" /><S className="h-5 w-32" /></div>{lines(3)}<S className="h-12 w-full" /></div></div></>,
};

export function PageSkeleton({ shape = 'list', page = false }) {
  // On a slow connection, say so after a few seconds rather than leave the placeholder without a word.
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 6000); return () => clearTimeout(t); }, []);
  return (
    <div role="status" aria-live="polite" className={`flex animate-fade flex-col gap-6 ${page ? 'page section-y' : ''}`}>
      <span className="sr-only">Loading</span>
      {slow && <p className="flex animate-rise items-center gap-2 text-sm text-muted"><Spinner className="h-4 w-4" />This is taking longer than usual. Your connection may be slow.</p>}
      {SHAPES[shape]}
    </div>
  );
}

/**
 * Label, hint and error around one control. The control gets aria-invalid and aria-describedby,
 * so screen readers announce the hint and the error with it.
 */
export function Field({ label, hint, error, children, id, optional = false }) {
  const auto = useId();
  const base = id || auto;
  const hintId = hint ? `${base}-hint` : undefined;
  const errorId = error ? `${base}-error` : undefined;
  const only = Children.count(children) === 1 && isValidElement(children) ? children : null;
  const control = only
    ? cloneElement(only, {
      'aria-invalid': error ? true : only.props['aria-invalid'],
      'aria-describedby': [only.props['aria-describedby'], errorId, !error && hintId].filter(Boolean).join(' ') || undefined,
    })
    : children;
  return (
    <div className="min-w-0">
      {label && (
        <label htmlFor={id} className="label">
          {label}{optional && <span className="ml-1 font-normal text-muted">(optional)</span>}
        </label>
      )}
      {control}
      {hint && !error && <p id={hintId} className="mt-1.5 text-sm text-muted">{hint}</p>}
      {error && <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger-fg"><AlertIcon kind="error" className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
    </div>
  );
}

const ALERT_ICON = { error: 'error', success: 'checkCircle', info: 'info', warn: 'alert' };

function AlertIcon({ kind, className = 'h-5 w-5' }) {
  return <Icon name={ALERT_ICON[kind]} className={className} />;
}

export function Alert({ kind = 'error', children }) {
  const styles = {
    error: 'border-danger-fg/25 bg-danger-soft text-danger-fg',
    success: 'border-success-fg/25 bg-success-soft text-success-fg',
    info: 'border-accent-fg/20 bg-accent-soft text-info-fg',
    warn: 'border-warning-fg/25 bg-warning-soft text-warning-fg',
  };
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${styles[kind]}`}>
      <AlertIcon kind={kind} className="mt-px h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1 [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2">{children}</div>
    </div>
  );
}

const TONES = {
  neutral: 'bg-surface-3 text-ink-2',
  info: 'bg-brand-tint text-info-fg',
  warning: 'bg-warning-soft text-warning-fg ring-1 ring-inset ring-current/25',
  orange: 'bg-orange-soft text-orange-fg',
  // Done states are solid: purple on white pages, white on purple ones.
  success: 'bg-ink text-canvas',
  danger: 'bg-danger-soft text-danger-fg',
};

/** Small status label. Tones come from the design tokens, so they work in dark mode. */
/**
 * The verified mark: a white tick on a deep purple circle with a thin white ring. Sits on the corner of a
 * profile picture, or beside a name where there's no picture. Screen readers hear "Verified"; a pointer
 * shows the same word as a tooltip.
 */
export function VerifiedBadge({ className = 'h-5 w-5' }) {
  return (
    <span role="img" aria-label="Verified" title="Verified"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-brand text-white ring-2 ring-white ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[62%] w-[62%]" fill="none" stroke="currentColor" strokeWidth="3.25" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}

/**
 * The last line of a dashboard card. It sits at the bottom of the card (mt-auto), so when two cards in a row
 * are stretched to the same height, the extra space falls above it and never between a label and its content.
 */
export function CardFooterLink({ to, children, dark = false }) {
  return (
    <div className="mt-auto pt-3">
      <Link to={to} className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold underline underline-offset-4 transition ${dark ? 'text-white decoration-white/40 hover:decoration-white' : 'text-brand-fg decoration-brand-fg/30 hover:decoration-brand-fg'}`}>
        {children}<Icon name="arrowRight" className="h-4 w-4" />
      </Link>
    </div>
  );
}

/** "Nothing waiting" inside a dashboard card: centred in whatever room the card has. */
export function AllClear({ children }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand-fg"><Icon name="check" className="h-6 w-6" /></span>
      <p className="text-muted">{children}</p>
    </div>
  );
}

/** Shown to logged-out visitors in place of the full creator list and creator profiles. compact: no page wrapper. */
export function SignUpToBrowse({ compact = false }) {
  const body = (
    <EmptyState icon={<Icon name="users" className="h-6 w-6" />} title="Sign up as a brand to see all creators"
      action={<div className="flex flex-wrap justify-center gap-3"><Link to="/signup?role=brand" className="btn-primary">Sign up as a brand</Link><Link to="/login" className="btn-outline">Log in</Link></div>}>
      Brands can browse every creator, watch their sample videos and order a package.
    </EmptyState>
  );
  return compact ? body : <div className="page max-w-[36rem] py-16">{body}</div>;
}

/**
 * Shown to a signed-in creator who opens the creator list or another creator's profile: those are for
 * brands. Points them to their own dashboard and profile instead of an error.
 */
export function NotForCreators({ ownSlug }) {
  return (
    <div className="page max-w-[36rem] py-16">
      <EmptyState icon={<Icon name="users" className="h-6 w-6" />} title="Creator profiles are for brands"
        action={<div className="flex flex-wrap justify-center gap-3"><Link to="/creator/work" className="btn-primary">Find hire posts</Link><Link to="/creator" className="btn-outline">Go to your dashboard</Link>{ownSlug && <Link to={`/c/${ownSlug}`} className="btn-ghost">View your public profile</Link>}</div>}>
        Brands browse and hire creators here. You find work on hire posts from brands, and your own profile and orders are on your dashboard.
      </EmptyState>
    </div>
  );
}

/**
 * A password box with an eye button inside it on the right that shows or hides what was typed. Hidden to start
 * with, and hidden again when its form is submitted. The button keeps the focus and the cursor in the box.
 */
export function PasswordInput({ className = 'input', ...props }) {
  const [show, setShow] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return undefined;
    const hide = () => setShow(false);
    form.addEventListener('submit', hide);
    return () => form.removeEventListener('submit', hide);
  }, []);
  return (
    <div className="relative">
      <input ref={ref} {...props} type={show ? 'text' : 'password'} className={`${className} pr-12`} />
      <button type="button" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} aria-controls={props.id}
        onMouseDown={(e) => e.preventDefault()} onClick={() => setShow((v) => !v)}
        className="absolute inset-y-0 right-1 my-auto flex h-10 w-10 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink">
        <Icon name={show ? 'eyeOff' : 'eye'} className="h-5 w-5" />
      </button>
    </div>
  );
}

export function Badge({ tone = 'neutral', children, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${TONES[tone] || TONES.neutral} ${className}`}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{children}
    </span>
  );
}

export function PlatformIcon({ platform, className = 'h-4 w-4', decorative = false }) {
  return <PlatformMark platform={platform} className={className} label={decorative ? undefined : PLATFORM_LABELS[platform]} />;
}

export const PLATFORM_TINT_CLASS = { tiktok: 'bg-tint-tiktok', instagram: 'bg-tint-instagram', youtube: 'bg-tint-youtube', facebook: 'bg-tint-facebook' };

export function Logo({ dark = false }) {
  // The mark is a megaphone (Tabler Icons "speakerphone", MIT) drawn on its own, with no box behind it:
  // deep purple on white, white on purple (dark, or anywhere inside .on-dark).
  return (
    <span className="group/logo inline-flex items-center gap-1.5 leading-none">
      <svg className={`block h-7 w-7 shrink-0 transition-transform duration-300 ease-spring motion-safe:group-hover/logo:-rotate-12 motion-safe:group-hover/logo:scale-110 ${dark ? 'text-white' : 'text-brand'}`}
        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 8a3 3 0 0 1 0 6" />
        <path d="M10 8v11a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-5" />
        <path d="M12 8l4.524-3.77a.9.9 0 0 1 1.476.692v12.156a.9.9 0 0 1-1.476.692L12 14H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h8" />
      </svg>
      <span className={`font-display text-[1.3125rem] leading-none font-bold tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>
        Influencer<span className="font-medium opacity-75">Hub</span>
      </span>
    </span>
  );
}

/** Title row for a dashboard or site page: title, an optional line under it and actions on the right. */
export function PageHeader({ title, description, actions, back }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 flex-[1_1_20rem]">
        {back && <Link to={back.to} className="group mb-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><Icon name="arrowLeft" className="h-4 w-4 transition-transform motion-safe:group-hover:-translate-x-0.5" />{back.label}</Link>}
        <h1 className="text-h1 font-bold">{title}</h1>
        {description && <p className="mt-2 max-w-[42rem] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

export function EmptyState({ title, children, action, icon }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-strong/50 bg-surface px-6 py-[clamp(2.5rem,6vw,4rem)] text-center">
      <span aria-hidden="true" className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-fg">
        {icon || <Icon name="box" className="h-6 w-6" />}
      </span>
      <h3 className="text-h3 font-bold">{title}</h3>
      {children && <p className="max-w-[28rem] text-muted">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** For a failed load: says so plainly and offers a retry. */
export function ErrorState({ title = 'Could not load this', children = 'Check your connection and try again.', onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-danger-fg/20 bg-surface px-6 py-[clamp(2.5rem,6vw,4rem)] text-center">
      <span aria-hidden="true" className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger-fg"><AlertIcon kind="error" className="h-6 w-6" /></span>
      <h3 className="text-h3 font-bold">{title}</h3>
      <p className="max-w-[28rem] text-muted">{children}</p>
      {onRetry && <button type="button" className="btn-outline mt-2" onClick={() => onRetry()}>Try again</button>}
    </div>
  );
}

/**
 * A row of filter buttons. They filter one list, so they are toggle buttons (aria-pressed),
 * not tabs. They wrap onto more lines rather than scroll sideways.
 */
export function FilterPills({ label, options, value, onChange }) {
  // The filled pill slides from the old choice to the new one (a tab indicator).
  const [ref, indicator] = useIndicator('[aria-pressed="true"]', [value, options.length]);
  return (
    <div ref={ref} role="group" aria-label={label} className="relative flex flex-wrap gap-2">
      {indicator('rounded-full bg-brand shadow-card')}
      {options.map(([k, v]) => (
        <button key={k || 'all'} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className="pill relative z-10 aria-pressed:border-transparent aria-pressed:bg-transparent aria-pressed:text-on-brand">{v}</button>
      ))}
    </div>
  );
}

/** A figure with a label, for dashboards. Pass `to` to make the whole tile a link. */
/**
 * Modal dialog on the native <dialog> element: focus stays inside, Escape closes it,
 * and focus returns to the button that opened it.
 */
export function Dialog({ open, onClose, title, children, footer }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop open:animate-pop">
      {open && (
        <div className="flex flex-col gap-4 p-6">
          <h2 id={titleId} className="text-h3 font-bold">{title}</h2>
          {children}
          {footer && <div className="mt-2 flex flex-wrap justify-end gap-3">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

/** Asks before an action that can't be undone. */
export function ConfirmDialog({ open, onClose, onConfirm, title, children, confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'primary', busy = false }) {
  const btn = { primary: 'btn-primary', danger: 'btn-danger', success: 'btn-success' }[tone];
  return (
    <Dialog open={open} onClose={onClose} title={title}
      footer={<>
        <button type="button" className="btn-ghost" onClick={onClose} disabled={busy}>{cancelLabel}</button>
        <button type="button" className={btn} onClick={onConfirm} disabled={busy}><BusyLabel busy={busy}>{confirmLabel}</BusyLabel></button>
      </>}>
      {children && <div className="text-ink-2">{children}</div>}
    </Dialog>
  );
}

/** Asks for a short required note, such as a reason the other side will read. */
export function PromptDialog({ open, onClose, onSubmit, title, label, hint, confirmLabel = 'Send', tone = 'primary', minLength = 3, busy = false }) {
  const [text, setText] = useState('');
  const id = useId();
  const btn = { primary: 'btn-primary', danger: 'btn-danger' }[tone];
  const close = () => { setText(''); onClose(); };
  return (
    <Dialog open={open} onClose={close} title={title}>
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (text.trim().length >= minLength) onSubmit(text.trim()); }}>
        <Field label={label} id={id} hint={hint}>
          <textarea id={id} rows={3} required minLength={minLength} className="input" value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={close} disabled={busy}>Cancel</button>
          <button type="submit" className={btn} disabled={busy || text.trim().length < minLength}><BusyLabel busy={busy}>{confirmLabel}</BusyLabel></button>
        </div>
      </form>
    </Dialog>
  );
}

/**
 * Splits an API validation error into per-field messages (by path, e.g. "socials.0.handle")
 * and one summary line for anything that doesn't match a field.
 */
export function apiErrors(err, knownPaths = []) {
  const fields = {};
  const rest = [];
  (Array.isArray(err?.details) ? err.details : []).forEach((d) => {
    const path = String(d.path ?? '');
    if (path && knownPaths.some((p) => path === p || path.startsWith(`${p}.`))) fields[path] = d.message;
    else rest.push(d.message);
  });
  const message = rest.length ? rest.join(' ') : Object.keys(fields).length ? 'Please fix the highlighted fields.' : err?.message || 'Something went wrong. Please try again.';
  return { fields, message };
}
