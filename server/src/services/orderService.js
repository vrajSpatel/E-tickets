import crypto from 'node:crypto';
import { Event } from '../models/Event.js';
import { Order } from '../models/Order.js';
import { Ticket } from '../models/Ticket.js';
import { confirmPayment } from './paymentService.js';
import { sendTicketEmail } from './emailService.js';
import { HttpError } from '../utils/httpError.js';

// The whole purchase, in order:
// validate (done by the route) → reserve tickets atomically → create a pending order
// → payment (mock) → fulfillOrder → send the email. If anything between the reservation
// and fulfillment fails, the reserved tickets are given back so they aren't lost.
export async function purchaseTickets({ eventId, buyerName, buyerEmail, quantity }) {
  // One atomic, conditional update: it only matches if there are enough tickets
  // left at this exact moment, and takes them in the same step. Two buyers can
  // never both get the last ticket. (Never read the count, check it, then write.)
  const event = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'published',
      startsAt: { $gt: new Date() },
      ticketsAvailable: { $gte: quantity },
    },
    { $inc: { ticketsAvailable: -quantity } },
    { returnDocument: 'after' },
  );
  if (!event) {
    throw await explainReservationFailure(eventId);
  }

  let order;
  let fulfillment;
  try {
    order = await Order.create({
      event: event._id,
      buyerName,
      buyerEmail,
      quantity,
      amountCents: event.priceCents * quantity,
      accessToken: crypto.randomBytes(24).toString('base64url'),
    });

    const payment = await confirmPayment(order);
    if (!payment.success) {
      throw new HttpError(402, 'Payment failed. You have not been charged.');
    }

    fulfillment = await fulfillOrder(order._id);
  } catch (err) {
    await releaseReservation(event._id, quantity, order?._id);
    throw err;
  }

  // The purchase is complete. The email is sent in the background: the buyer doesn't
  // wait for it, and if it fails we only log it. The tickets are already valid and on
  // the confirmation page, so an email problem must never undo the purchase.
  if (fulfillment.created) {
    sendTicketEmail(order._id).catch((err) => {
      console.error(`Email: could not send tickets for order ${order._id}:`, err.message);
    });
  }

  return order;
}

// The single place where an order is completed. Safe to call any number of times:
// the atomic pending → paid update can only succeed once, and only the call that
// wins it creates the tickets. A payment webhook will call this too, and webhooks
// can be delivered more than once.
export async function fulfillOrder(orderId) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: 'pending' },
    { $set: { status: 'paid' } },
    { returnDocument: 'after' },
  );

  if (!order) {
    // Already paid (or cancelled) by an earlier call: nothing to do.
    return { order: await Order.findById(orderId), created: false };
  }

  const tickets = Array.from({ length: order.quantity }, (_, index) => ({
    order: order._id,
    event: order.event,
    number: index + 1,
    holderName: order.buyerName,
  }));
  await Ticket.insertMany(tickets);

  return { order, created: true };
}

// Gives reserved tickets back after a failed purchase. If the order exists, it is
// cancelled first, atomically and only if still pending, so the tickets can only
// ever be returned once (and never for an order that was already paid).
async function releaseReservation(eventId, quantity, orderId) {
  if (orderId) {
    const cancelled = await Order.findOneAndUpdate(
      { _id: orderId, status: 'pending' },
      { $set: { status: 'cancelled' } },
    );
    if (!cancelled) return;
  }
  await Event.updateOne({ _id: eventId }, { $inc: { ticketsAvailable: quantity } });
}

// The reservation matched nothing: look at the event to tell the buyer why.
async function explainReservationFailure(eventId) {
  const event = await Event.findOne({ _id: eventId, status: 'published' });
  if (!event) {
    return new HttpError(404, 'Event not found');
  }
  if (event.startsAt <= new Date()) {
    return new HttpError(409, 'Ticket sales for this event have closed');
  }
  if (event.ticketsAvailable === 0) {
    return new HttpError(409, 'Sorry, this event just sold out');
  }
  return new HttpError(409, `Only ${event.ticketsAvailable} tickets left. Choose a smaller quantity.`);
}
