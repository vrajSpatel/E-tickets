import { useEffect, useState } from 'react';

// Temporary home page for Step 1: proves the client can reach the API through the Vite proxy.
// Replaced by real pages and React Router in Step 2.
export default function App() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error(`Server responded with ${res.status}`);
        return res.json();
      })
      .then(setHealth)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Event Ticketing</h1>
      <p className="mt-2 text-stone-600">
        Sell tickets, send QR codes, check people in at the door.
      </p>

      <div className="mt-8 rounded-lg border border-stone-200 bg-white p-4">
        <h2 className="text-sm font-medium text-stone-500">System status</h2>
        {error && <p className="mt-2 text-red-700">Can't reach the API: {error}</p>}
        {!error && !health && <p className="mt-2 text-stone-500">Checking…</p>}
        {health && (
          <dl className="mt-2 grid grid-cols-2 gap-y-1 text-sm">
            <dt className="text-stone-500">API</dt>
            <dd className="font-medium text-accent-700">{health.status}</dd>
            <dt className="text-stone-500">Database</dt>
            <dd className="font-medium text-accent-700">{health.database}</dd>
          </dl>
        )}
      </div>
    </main>
  );
}
