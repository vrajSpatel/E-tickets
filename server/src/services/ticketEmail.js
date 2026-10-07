import { escapeHtml, formatEventDate, formatPrice } from '../utils/format.js';

// Builds the "your tickets" email: subject, HTML, plain text and the QR images.
// Email clients ignore <style> tags and block data: URLs, so the HTML uses inline styles,
// and each QR code is attached as a PNG and shown with <img src="cid:...">.
export function buildTicketEmail({ order, event, tickets, orderUrl }) {
  const when = formatEventDate(event.startsAt);
  const total = formatPrice(order.amountCents);

  const attachments = tickets.map((ticket) => ({
    filename: `ticket-${ticket.number}.png`,
    // ticket.qrCode is a data URL ("data:image/png;base64,...."): keep the part after the comma
    content: Buffer.from(ticket.qrCode.split(',')[1], 'base64'),
    contentType: 'image/png',
    cid: `ticket-${ticket.number}@event-ticketing`,
  }));

  const ticketsHtml = tickets
    .map(
      (ticket) => `
        <div style="border:1px solid #e7e5e4;border-radius:8px;padding:16px;margin:16px 0;text-align:center;">
          <p style="margin:0 0 8px;font-weight:600;">
            Ticket ${ticket.number} of ${order.quantity} · ${escapeHtml(ticket.holderName)}
          </p>
          <img src="cid:ticket-${ticket.number}@event-ticketing" width="220" height="220" alt="QR code for ticket ${ticket.number}" />
          <p style="margin:8px 0 0;font-family:monospace;font-size:11px;color:#78716c;word-break:break-all;">
            ${ticket.code}
          </p>
        </div>`,
    )
    .join('');

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#1c1917;max-width:560px;margin:0 auto;">
      <h1 style="font-size:22px;margin:0 0 4px;">You're going to ${escapeHtml(event.title)}</h1>
      <p style="margin:0;color:#57534e;">${escapeHtml(when)} · ${escapeHtml(event.venue)}</p>
      <p style="margin:16px 0 0;">
        Hi ${escapeHtml(order.buyerName)}, here are your ${order.quantity} ticket(s). Total: ${total}.
      </p>
      ${ticketsHtml}
      <p>Show one QR code per person at the door. Each code can only be used once.</p>
      <p>
        <a href="${orderUrl}" style="color:#4338ca;font-weight:600;">View your tickets online</a>
      </p>
    </div>`;

  const text = [
    `You're going to ${event.title}`,
    `${when} · ${event.venue}`,
    '',
    `Hi ${order.buyerName}, here are your ${order.quantity} ticket(s). Total: ${total}.`,
    '',
    ...tickets.map((ticket) => `Ticket ${ticket.number}: ${ticket.code}`),
    '',
    `View your tickets (with QR codes): ${orderUrl}`,
  ].join('\n');

  return { subject: `Your tickets for ${event.title}`, html, text, attachments };
}
