import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useApi } from '../../hooks/useApi.js';
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js';
import { buttonClass } from '../../components/Button.jsx';
import Badge from '../../components/Badge.jsx';
import StatTile from '../../components/StatTile.jsx';
import Loading from '../../components/Loading.jsx';
import Alert from '../../components/Alert.jsx';
import { formatEventDate, formatPrice } from '../../utils/format.js';

const REFRESH_EVERY_MS = 10000;

function formatTime(date) {
  return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// One event's dashboard: headline numbers and the attendee list, refreshed every
// 10 seconds so check-ins at the door show up while the organizer watches.
export default function EventDashboardPage() {
  const { id } = useParams();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim());

  const dashboard = useApi(`/organizer/events/${id}/dashboard`);
  const attendees = useApi(`/organizer/events/${id}/attendees?search=${encodeURIComponent(debouncedSearch)}`);
  const reloadDashboard = dashboard.reload;
  const reloadAttendees = attendees.reload;

  useEffect(() => {
    const timer = setInterval(() => {
      reloadDashboard();
      reloadAttendees();
    }, REFRESH_EVERY_MS);
    return () => clearInterval(timer); // stop when leaving the page
  }, [reloadDashboard, reloadAttendees]);

  // Only the first load shows "Loading…"; refreshes keep the old numbers on screen.
  if (!dashboard.data) {
    if (dashboard.error) {
      return (
        <div className="space-y-4">
          <Link to="/organizer" className="text-sm text-stone-600 hover:text-stone-900">
            ← My events
          </Link>
          {dashboard.error.status === 404 ? (
            <Alert>Event not found.</Alert>
          ) : (
            <Alert onRetry={reloadDashboard}>{dashboard.error.message}</Alert>
          )}
        </div>
      );
    }
    return <Loading />;
  }

  const { event, stats } = dashboard.data;
  const isPublished = event.status === 'published';

  return (
    <div>
      <Link to="/organizer" className="text-sm text-stone-600 hover:text-stone-900">
        ← My events
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="wrap-break-word text-2xl font-semibold tracking-tight">{event.title}</h1>
            <Badge tone={isPublished ? 'accent' : 'neutral'}>{isPublished ? 'Published' : 'Draft'}</Badge>
          </div>
          <p className="text-stone-600">
            {formatEventDate(event.startsAt)} · {event.venue}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/organizer/events/${id}/checkin`} className={buttonClass()}>
            Check-in
          </Link>
          <Link to={`/organizer/events/${id}/edit`} className={buttonClass('secondary')}>
            Edit
          </Link>
          {isPublished && (
            <Link to={`/events/${id}`} className={buttonClass('secondary')}>
              Public page
            </Link>
          )}
        </div>
      </div>

      {dashboard.error && (
        <div className="mt-4">
          <Alert>Couldn't refresh: {dashboard.error.message}</Alert>
        </div>
      )}

      <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Event numbers">
        <StatTile
          label="Tickets sold"
          value={stats.ticketsSold}
          detail={`of ${stats.capacity}`}
          meter={{ value: stats.ticketsSold, max: stats.capacity }}
        />
        <StatTile
          label="Checked in"
          value={stats.checkedIn}
          detail={`of ${stats.ticketsSold}`}
          meter={{ value: stats.checkedIn, max: stats.ticketsSold }}
        />
        <StatTile label="Revenue" value={formatPrice(stats.revenueCents)} />
        <StatTile label="Orders" value={stats.orders} />
      </section>
      <p className="mt-2 text-xs text-stone-500">
        Updates every 10 seconds.
        {stats.ticketsPending > 0 && ` ${stats.ticketsPending} more tickets are reserved while payment completes.`}
      </p>

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Attendees
            {attendees.data && <span className="ml-2 text-sm font-normal text-stone-500">{attendees.data.total}</span>}
          </h2>
          <div className="w-full sm:w-72">
            <label htmlFor="attendee-search" className="sr-only">
              Search attendees
            </label>
            <input
              id="attendee-search"
              type="search"
              placeholder="Search by name or email"
              maxLength={100}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-accent-500"
            />
          </div>
        </div>

        <div className="mt-3">
          {attendees.error && <Alert>{attendees.error.message}</Alert>}
          {!attendees.data && !attendees.error && <Loading text="Loading attendees…" />}
          {attendees.data && <AttendeeList result={attendees.data} search={debouncedSearch} />}
        </div>
      </section>
    </div>
  );
}

function AttendeeList({ result, search }) {
  const { attendees, total } = result;

  if (attendees.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
        {search ? `No attendees match "${search}".` : 'No tickets sold yet. Share the public event page to start selling.'}
      </div>
    );
  }

  return (
    <>
      <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
        {attendees.map((attendee) => {
          const checkedIn = attendee.tickets.filter((ticket) => ticket.status === 'used').length;
          return (
            <li key={attendee._id} className="p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="font-medium">{attendee.buyerName}</p>
                <Badge tone={checkedIn === attendee.quantity ? 'accent' : 'neutral'}>
                  {checkedIn} of {attendee.quantity} checked in
                </Badge>
              </div>
              <p className="truncate text-sm text-stone-600">
                {attendee.buyerEmail} · {attendee.quantity} {attendee.quantity === 1 ? 'ticket' : 'tickets'} ·{' '}
                {formatPrice(attendee.amountCents)}
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500">
                {attendee.tickets.map((ticket) => (
                  <li key={ticket._id}>
                    Ticket {ticket.number}:{' '}
                    {ticket.status === 'used' ? `in at ${formatTime(ticket.checkedInAt)}` : 'not yet'}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
      {total > attendees.length && (
        <p className="mt-2 text-sm text-stone-500">
          Showing {attendees.length} of {total}. Search to find someone specific.
        </p>
      )}
    </>
  );
}
