import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <div className="py-12 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-2 text-stone-600">The page you're looking for doesn't exist.</p>
      <Link to="/" className="mt-4 inline-block font-medium text-accent-700 hover:underline">
        Back to events
      </Link>
    </div>
  );
}
