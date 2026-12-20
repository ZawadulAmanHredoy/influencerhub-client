import { Link, isRouteErrorResponse, useRouteError } from 'react-router';

/** Shown when a page fails to render, instead of React Router's default error screen. */
export default function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <div role="alert" className="page flex max-w-[36rem] flex-col items-center gap-4 py-[clamp(4rem,12vw,7rem)] text-center">
      <h1 className="text-h1 font-bold">{notFound ? 'Page not found' : 'Something went wrong'}</h1>
      <p className="text-muted">{notFound ? 'The page you were looking for does not exist.' : 'This page could not be shown. Try again, or go back to the home page.'}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {!notFound && <button type="button" className="btn-primary" onClick={() => window.location.reload()}>Try again</button>}
        <Link to="/" className="btn-outline">Go home</Link>
      </div>
    </div>
  );
}
