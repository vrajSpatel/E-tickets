// Formatting for text the server writes itself (emails).
// Keep CURRENCY in sync with client/src/utils/format.js.
const CURRENCY = 'USD';

const priceFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: CURRENCY });

// 1550 → "$15.50"
export function formatPrice(cents) {
  return cents === 0 ? 'Free' : priceFormatter.format(cents / 100);
}

// 1 → "1 ticket", 3 → "3 tickets"
export function countTickets(count) {
  return `${count} ${count === 1 ? 'ticket' : 'tickets'}`;
}

// "Fri, Nov 20, 2026, 7:30 PM EST". The server doesn't know the reader's time zone,
// so it uses its own and always names it, so the time is never ambiguous.
export function formatEventDate(date) {
  return new Date(date).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

// Makes user-written text safe to put inside HTML: "<b>" becomes "&lt;b&gt;".
// Without it, a buyer named "<img src=x onerror=...>" could inject HTML into the email.
export function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
