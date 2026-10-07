import { useApi } from '../hooks/useApi.js';
import EventCard from '../components/EventCard.jsx';
import Loading from '../components/Loading.jsx';
import Alert from '../components/Alert.jsx';

// Public home page: upcoming published events.
export default function HomePage() {
  const { data, error, loading, reload } = useApi('/events');

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Upcoming events</h1>
      <p className="mt-1 text-stone-600">Get your tickets and skip the queue at the door.</p>

      <div className="mt-6">
        {loading && <Loading text="Loading events…" />}
        {error && <Alert onRetry={reload}>{error.message}</Alert>}
        {data && data.events.length === 0 && (
          <div className="rounded-lg border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
            No upcoming events yet. Check back soon.
          </div>
        )}
        {data && data.events.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {data.events.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
