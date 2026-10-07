import { Link } from 'react-router';
import AvailabilityBadge from './AvailabilityBadge.jsx';
import { formatEventDate, formatPrice } from '../utils/format.js';

// One event in the public list. The whole card is a link to the event page.
export default function EventCard({ event }) {
  const date = new Date(event.startsAt);

  return (
    <Link
      to={`/events/${event._id}`}
      className="flex gap-4 rounded-lg border border-stone-200 bg-white p-4 transition-colors hover:border-accent-500"
    >
      <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-md bg-accent-50 py-2 text-accent-700">
        <span className="text-xs font-medium uppercase">
          {date.toLocaleString(undefined, { month: 'short' })}
        </span>
        <span className="text-xl font-semibold leading-tight">{date.getDate()}</span>
      </div>

      <div className="min-w-0 flex-1">
        <h2 className="truncate font-semibold">{event.title}</h2>
        <p className="truncate text-sm text-stone-600">{event.venue}</p>
        <p className="text-sm text-stone-500">{formatEventDate(event.startsAt)}</p>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-sm font-medium">{formatPrice(event.priceCents)}</span>
          <AvailabilityBadge ticketsAvailable={event.ticketsAvailable} />
        </div>
      </div>
    </Link>
  );
}
