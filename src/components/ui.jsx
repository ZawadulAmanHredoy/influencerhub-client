import { PLATFORM_LABELS } from '../lib/format';

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".2" strokeWidth="3" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function PageSpinner() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-brand" role="status">
      <Spinner className="h-8 w-8" /><span className="sr-only">Loading</span>
    </div>
  );
}

export function Field({ label, hint, error, children, id }) {
  return (
    <div>
      {label && <label htmlFor={id} className="label">{label}</label>}
      {children}
      {hint && !error && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
      {error && <p className="mt-1.5 text-sm font-medium text-red-700" role="alert">{error}</p>}
    </div>
  );
}

export function Alert({ kind = 'error', children }) {
  const styles = {
    error: 'border-red-200 bg-red-50 text-red-800',
    success: 'border-green-200 bg-green-50 text-green-900',
    info: 'border-[#DAD6F5] bg-brand-soft text-brand-dark',
    warn: 'border-amber-200 bg-amber-50 text-amber-900',
  };
  return <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm ${styles[kind]}`}>{children}</div>;
}

export function PlatformIcon({ platform, className = 'h-4 w-4' }) {
  const paths = {
    tiktok: <path d="M14 3v11.5a3.5 3.5 0 1 1-3-3.46M14 3c.5 2.5 2.5 4.5 5 4.5" />,
    instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></>,
    youtube: <><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="M10 9.5v5l4.5-2.5z" fill="currentColor" /></>,
    facebook: <path d="M14.5 8H16V4.5h-2.2C11.4 4.5 10 6 10 8.3V10H8v3.5h2V21h3.5v-7.5H16l.5-3.5h-3V8.7c0-.4.3-.7 1-.7z" />,
  };
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" role="img" aria-label={PLATFORM_LABELS[platform]}>
      {paths[platform]}
    </svg>
  );
}

export function Logo({ dark = false }) {
  return (
    <span className={`font-display text-[22px] font-bold ${dark ? 'text-white' : 'text-ink'}`}>
      Influencer<span className={dark ? 'text-sun' : 'text-brand'}>Hub</span>
    </span>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <h3 className="text-lg font-bold">{title}</h3>
      {children && <p className="max-w-md text-muted">{children}</p>}
      {action}
    </div>
  );
}
