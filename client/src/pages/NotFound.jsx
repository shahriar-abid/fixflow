import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-bold tracking-tight">404</p>
      <h1 className="mt-3 text-xl font-semibold">Page not found</h1>
      <p className="mt-1 text-sm text-ink-3">The link may be old, or the page has moved.</p>
      <Link to="/" className="mt-6 inline-flex h-11 items-center rounded-full bg-primary px-5 font-semibold text-white hover:bg-primary-dark">
        Go to home
      </Link>
    </div>
  );
}
