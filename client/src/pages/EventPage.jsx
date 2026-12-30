import { Link, useParams } from 'react-router';
import { useApi } from '../hooks/useApi.js';
import AvailabilityBadge from '../components/AvailabilityBadge.jsx';
import BuyForm from '../components/BuyForm.jsx';
import Loading from '../components/Loading.jsx';
import Alert from '../components/Alert.jsx';
import { formatEventDate, formatPrice } from '../utils/format.js';

// Public event detail page.
export default function EventPage() {
  const { id } = useParams();
  const { data, error, loading, reload } = useApi(`/events/${id}`);

  // A reload keeps the page (and the half-filled form) on screen
  if (loading && !data) return <Loading />;

  if (error) {
    return (
      <div className="py-12 text-center">
        {error.status === 404 ? (
          <>
            <h1 className="text-2xl font-semibold tracking-tight">Event not found</h1>
            <p className="mt-2 text-stone-600">It may have been unpublished or the link is wrong.</p>
          </>
        ) : (
          <Alert onRetry={reload}>{error.message}</Alert>
        )}
        <Link to="/" className="mt-4 inline-block font-medium text-accent-700 hover:underline">
          Back to events
        </Link>
      </div>
    );
  }

  const { event } = data;
  const hasStarted = new Date(event.startsAt) <= new Date();

  return (
    <div>
      <Link to="/" className="text-sm text-stone-600 hover:text-stone-900">
        ← All events
      </Link>

      <div className="mt-4 grid gap-6 md:grid-cols-3">
        <article className="md:col-span-2">
          <h1 className="text-3xl font-semibold tracking-tight">{event.title}</h1>
          <p className="mt-1 text-sm text-stone-500">Hosted by {event.organizer.name}</p>

          <dl className="mt-4 space-y-1 text-stone-700">
            <div>
              <dt className="sr-only">When</dt>
              <dd className="font-medium">{formatEventDate(event.startsAt)}</dd>
            </div>
            <div>
              <dt className="sr-only">Where</dt>
              <dd>{event.venue}</dd>
            </div>
          </dl>

          {event.description && (
            // whitespace-pre-line keeps the organizer's line breaks. React escapes the
            // text, so HTML typed into a description is shown as text, never run.
            <p className="mt-6 whitespace-pre-line leading-relaxed text-stone-700">{event.description}</p>
          )}
        </article>

        <aside className="h-fit rounded-lg border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-2xl font-semibold">{formatPrice(event.priceCents)}</span>
            <AvailabilityBadge ticketsAvailable={event.ticketsAvailable} />
          </div>
          <p className="mt-1 text-sm text-stone-500">per ticket</p>

          {hasStarted && <p className="mt-4 text-sm text-stone-600">Ticket sales for this event have closed.</p>}
          {!hasStarted && event.ticketsAvailable === 0 && (
            <p className="mt-4 text-sm text-stone-600">This event is sold out.</p>
          )}
          {!hasStarted && event.ticketsAvailable > 0 && <BuyForm event={event} onConflict={reload} />}
        </aside>
      </div>
    </div>
  );
}
