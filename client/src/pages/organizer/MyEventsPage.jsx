import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../api.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import Button, { buttonClass } from '../../components/Button.jsx';
import Badge from '../../components/Badge.jsx';
import Loading from '../../components/Loading.jsx';
import Alert from '../../components/Alert.jsx';
import { formatEventDate, formatPrice } from '../../utils/format.js';

// The organizer's home: all their events, with publish/unpublish and edit.
export default function MyEventsPage() {
  const { user } = useAuth();
  const { data, setData, error, loading, reload } = useApi('/organizer/events');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);

  async function changeStatus(event, status) {
    setActionError('');
    setBusyId(event._id);
    try {
      const { event: updated } = await api.patch(`/organizer/events/${event._id}/status`, { status });
      // Swap the updated event into the list, without reloading the whole page
      setData({ events: data.events.map((e) => (e._id === updated._id ? updated : e)) });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My events</h1>
          <p className="mt-1 text-stone-600">Signed in as {user.name}</p>
        </div>
        <Link to="/organizer/events/new" className={buttonClass()}>
          New event
        </Link>
      </div>

      <div className="mt-6 space-y-3">
        <Alert>{actionError}</Alert>
        {loading && <Loading text="Loading your events…" />}
        {error && <Alert onRetry={reload}>{error.message}</Alert>}

        {data && data.events.length === 0 && (
          <div className="rounded-lg border border-dashed border-stone-300 bg-white p-8 text-center">
            <p className="text-stone-600">You haven't created any events yet.</p>
            <Link to="/organizer/events/new" className={buttonClass('primary', 'mt-4')}>
              Create your first event
            </Link>
          </div>
        )}

        {data && data.events.length > 0 && (
          <ul className="space-y-3">
            {data.events.map((event) => {
              const isPublished = event.status === 'published';
              return (
                <li
                  key={event._id}
                  className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate font-semibold">
                        <Link to={`/organizer/events/${event._id}`} className="hover:text-accent-700 hover:underline">
                          {event.title}
                        </Link>
                      </h2>
                      <Badge tone={isPublished ? 'accent' : 'neutral'}>
                        {isPublished ? 'Published' : 'Draft'}
                      </Badge>
                    </div>
                    <p className="text-sm text-stone-600">
                      {formatEventDate(event.startsAt)} · {event.venue}
                    </p>
                    <p className="text-sm text-stone-500">
                      {event.ticketsSold} / {event.capacity} sold · {formatPrice(event.priceCents)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link to={`/organizer/events/${event._id}`} className={buttonClass('secondary')}>
                      Dashboard
                    </Link>
                    <Button
                      variant={isPublished ? 'secondary' : 'primary'}
                      disabled={busyId === event._id}
                      onClick={() => changeStatus(event, isPublished ? 'draft' : 'published')}
                    >
                      {isPublished ? 'Unpublish' : 'Publish'}
                    </Button>
                    {(isPublished || event.ticketsSold > 0) && (
                      <Link to={`/organizer/events/${event._id}/checkin`} className={buttonClass('secondary')}>
                        Check-in
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
