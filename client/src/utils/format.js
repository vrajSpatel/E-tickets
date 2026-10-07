// Formatting helpers shared by every page.

// The currency every price is shown in. Change it here to sell in another currency.
export const CURRENCY = 'USD';

// `undefined` as the locale means "use the visitor's browser settings".
const priceFormatter = new Intl.NumberFormat(undefined, { style: 'currency', currency: CURRENCY });

// Prices travel and are stored as whole cents (1550). They only become
// dollars at the edges: when shown to a person, or typed in by one.

// 1550 → "$15.50", 0 → "Free"
export function formatPrice(cents) {
  return cents === 0 ? 'Free' : priceFormatter.format(cents / 100);
}

// "15.5" typed in a form → 1550.
// Math.round removes float noise: 19.99 * 100 is 1998.9999999999998 in JavaScript.
export function dollarsToCents(value) {
  return Math.round(Number(value) * 100);
}

// 1550 → "15.50", to fill in a price input
export function centsToDollars(cents) {
  return (cents / 100).toFixed(2);
}

// "Fri, Nov 20, 2026, 7:30 PM" in the visitor's own locale and time zone
export function formatEventDate(isoDate) {
  return new Date(isoDate).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// ISO date from the API → "2026-11-20T19:30", the local-time format
// that <input type="datetime-local"> expects.
export function toDateTimeInputValue(isoDate) {
  const date = new Date(isoDate);
  const pad = (number) => String(number).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}
