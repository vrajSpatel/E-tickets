import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { config } from '../config.js';
import { Ticket } from '../models/Ticket.js';
import { objectIdPattern } from '../utils/schemas.js';

// HMAC-SHA256 of the ticket id with QR_SECRET, as base64url (URL-safe, no padding).
// Only the server knows QR_SECRET, so only the server can make a valid signature.
function sign(ticketId) {
  return crypto.createHmac('sha256', config.qrSecret).update(ticketId).digest('base64url');
}

// The text inside a ticket's QR code: "<ticketId>.<signature>"
export function createTicketCode(ticketId) {
  const id = String(ticketId);
  return `${id}.${sign(id)}`;
}

// Checks a scanned code. Returns the ticket id if we signed it, otherwise null.
// Pure computation: a forged code is rejected without touching the database.
export function verifyTicketCode(code) {
  const parts = String(code).trim().split('.');
  if (parts.length !== 2) return null;

  const [ticketId, signature] = parts;
  if (!objectIdPattern.test(ticketId)) return null;

  const expected = Buffer.from(sign(ticketId));
  const given = Buffer.from(signature);
  // timingSafeEqual takes the same time wherever the bytes differ, so response times
  // can't reveal how much of a guessed signature was right. It needs equal lengths.
  if (given.length !== expected.length) return null;
  return crypto.timingSafeEqual(given, expected) ? ticketId : null;
}

// Checks a ticket in at the door of one event. Returns { result, ticket }, where result is
// 'valid' (checked in now), 'used' (already checked in earlier) or 'invalid'.
export async function checkInTicket(code, eventId) {
  const ticketId = verifyTicketCode(code);
  if (!ticketId) {
    return { result: 'invalid' };
  }

  // One atomic update that only matches a ticket that is still valid. If two scanners
  // scan the same ticket at the same moment, only one of them can win this.
  const ticket = await Ticket.findOneAndUpdate(
    { _id: ticketId, event: eventId, status: 'valid' },
    { $set: { status: 'used', checkedInAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (ticket) {
    return { result: 'valid', ticket };
  }

  // No match: either it was already used, or it isn't a ticket for this event.
  const existing = await Ticket.findOne({ _id: ticketId, event: eventId });
  return existing ? { result: 'used', ticket: existing } : { result: 'invalid' };
}

// All tickets of an order, each with its code and a QR code image (PNG as a data URL),
// ready to show on the confirmation page or attach to an email.
export async function getTicketsWithQrCodes(orderId) {
  const tickets = await Ticket.find({ order: orderId }).sort({ number: 1 });

  return Promise.all(
    tickets.map(async (ticket) => {
      const code = createTicketCode(ticket._id);
      const qrCode = await QRCode.toDataURL(code, { margin: 1, width: 280 });
      return { ...ticket.toJSON(), code, qrCode };
    }),
  );
}
