import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { config } from '../config.js';
import { Ticket } from '../models/Ticket.js';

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
