import { Order } from '../models/Order.js';
import { Ticket } from '../models/Ticket.js';

const MAX_ATTENDEES = 100;

// Headline numbers for one event's dashboard. The three queries don't depend on
// each other, so they run in parallel with Promise.all.
export async function getEventStats(event) {
  const [orderTotals, ticketsIssued, checkedIn] = await Promise.all([
    // Aggregation: let MongoDB add up the paid orders instead of loading them all
    Order.aggregate([
      { $match: { event: event._id, status: 'paid' } },
      { $group: { _id: null, revenueCents: { $sum: '$amountCents' }, orders: { $sum: 1 } } },
    ]),
    Ticket.countDocuments({ event: event._id }),
    Ticket.countDocuments({ event: event._id, status: 'used' }),
  ]);

  // $group returns no document at all when nothing matched
  const totals = orderTotals[0] ?? { revenueCents: 0, orders: 0 };

  return {
    capacity: event.capacity,
    ticketsSold: ticketsIssued,
    // Taken off ticketsAvailable but not paid yet (only possible with a real payment gateway)
    ticketsPending: event.ticketsSold - ticketsIssued,
    checkedIn,
    revenueCents: totals.revenueCents,
    orders: totals.orders,
  };
}

// Turns text into a pattern that matches it literally. Without this, a search for "a.b"
// would treat "." as "any character", and input like "(a+)+$" could make the regex
// engine run for a very long time (ReDoS).
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Paid orders for an event (optionally filtered by buyer name or email), each with its tickets.
export async function listAttendees(eventId, search) {
  const filter = { event: eventId, status: 'paid' };
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i'); // 'i' = case-insensitive
    filter.$or = [{ buyerName: pattern }, { buyerEmail: pattern }];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .select('buyerName buyerEmail quantity amountCents createdAt') // never the accessToken
      .sort({ buyerName: 1 })
      .limit(MAX_ATTENDEES)
      .lean(),
    Order.countDocuments(filter),
  ]);

  // One query for all their tickets, then group them by order in JavaScript
  const tickets = await Ticket.find({ order: { $in: orders.map((order) => order._id) } })
    .select('order number status checkedInAt')
    .sort({ number: 1 })
    .lean();

  const ticketsByOrder = new Map();
  for (const ticket of tickets) {
    const key = String(ticket.order);
    if (!ticketsByOrder.has(key)) ticketsByOrder.set(key, []);
    ticketsByOrder.get(key).push({
      _id: ticket._id,
      number: ticket.number,
      status: ticket.status,
      checkedInAt: ticket.checkedInAt,
    });
  }

  const attendees = orders.map((order) => ({
    ...order,
    tickets: ticketsByOrder.get(String(order._id)) ?? [],
  }));

  return { attendees, total };
}
