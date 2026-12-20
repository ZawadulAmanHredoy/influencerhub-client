import { Link } from 'react-router';

export function NotFound() {
  return (
    <div className="page flex max-w-[36rem] flex-col items-center gap-4 py-[clamp(4rem,12vw,7rem)] text-center">
      <p aria-hidden="true" className="font-display text-display font-bold text-brand-fg">404</p>
      <h1 className="text-h1 font-bold">Page not found</h1>
      <p className="text-muted">The page you were looking for does not exist.</p>
      <Link to="/" className="btn-primary">Go home</Link>
    </div>
  );
}
