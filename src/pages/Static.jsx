import { Link } from 'react-router';

export function Placeholder({ title }) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-4 text-muted">This page is being written and will be published before launch.</p>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-6 py-24 text-center">
      <h1 className="text-4xl font-bold">Page not found</h1>
      <p className="text-muted">The page you were looking for does not exist.</p>
      <Link to="/" className="btn-primary">Go home</Link>
    </div>
  );
}
