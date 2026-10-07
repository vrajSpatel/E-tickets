import { Link, useParams, useSearchParams } from 'react-router';
import { useApi } from '../hooks/useApi.js';
import Loading from '../components/Loading.jsx';
import Alert from '../components/Alert.jsx';
import { formatEventDate, formatPrice } from '../utils/format.js';

// Order confirmation: the buyer's tickets with their QR codes.
// The link contains the order's secret token; it's the buyer's key to these tickets.
export default function OrderPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const { data, error, loading, reload } = useApi(`/orders/${id}?token=${encodeURIComponent(token)}`);

  if (loading) return <Loading text="Loading your tickets…" />;

  if (error) {
    return (
      <div className="py-12 text-center">
        {error.status === 404 ? (
          <>
            <h1 className="text-2xl font-semibold tracking-tight">Order not found</h1>
            <p className="mt-2 text-stone-600">Check that you opened the full link from your confirmation.</p>
          </>
        ) : (
          <Alert onRetry={reload}>{error.message}</Alert>
        )}
      </div>
    );
  }

  const { order, tickets } = data;
  const { event } = order;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">
        {order.status === 'paid' ? "You're going!" : 'Order not completed'}
      </h1>
      <p className="mt-1 text-stone-600">
        {order.status === 'paid'
          ? 'Show a QR code at the door. Each ticket can be scanned once.'
          : "This order wasn't completed, so no tickets were issued."}
      </p>
      {order.status === 'paid' && (
        <p className="mt-1 text-sm text-stone-500">
          We've also emailed your tickets to {order.buyerEmail}. Bookmark this page to find them again.
        </p>
      )}

      <section className="mt-6 rounded-lg border border-stone-200 bg-white p-4">
        <h2 className="font-semibold">{event.title}</h2>
        <p className="text-sm text-stone-600">
          {formatEventDate(event.startsAt)} · {event.venue}
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-y-1 text-sm sm:grid-cols-4">
          <dt className="text-stone-500">Name</dt>
          <dd>{order.buyerName}</dd>
          <dt className="text-stone-500">Email</dt>
          <dd className="truncate">{order.buyerEmail}</dd>
          <dt className="text-stone-500">Tickets</dt>
          <dd>{order.quantity}</dd>
          <dt className="text-stone-500">Total</dt>
          <dd>{formatPrice(order.amountCents)}</dd>
        </dl>
      </section>

      {tickets.length > 0 && (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {tickets.map((ticket) => (
            <li key={ticket._id} className="rounded-lg border border-stone-200 bg-white p-4 text-center">
              <p className="text-sm font-medium text-stone-700">
                Ticket {ticket.number} of {order.quantity} · {ticket.holderName}
              </p>
              <img
                src={ticket.qrCode}
                alt={`QR code for ticket ${ticket.number}`}
                className="mx-auto mt-3 h-56 w-56"
              />
              {/* The same code as text, for manual entry if the QR can't be scanned */}
              <p className="mt-3 break-all font-mono text-xs text-stone-500">{ticket.code}</p>
              {ticket.status === 'used' && (
                <p className="mt-2 text-sm font-medium text-amber-800">
                  Checked in at {new Date(ticket.checkedInAt).toLocaleTimeString()}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      <Link to="/" className="mt-8 inline-block font-medium text-accent-700 hover:underline">
        Browse more events
      </Link>
    </div>
  );
}
