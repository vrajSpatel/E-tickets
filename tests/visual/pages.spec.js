import { test, expect } from '@playwright/test';

// Fixed answers and a fixed clock, so a difference always means the design changed
const NOW = new Date('2026-06-01T12:00:00-03:00');
const QR = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 2"><path d="M0 0h1v1h1v1H1V1H0z"/></svg>');

const event = {
  _id: 'aaaaaaaaaaaaaaaaaaaaaaa1',
  title: 'Riverside Indie Showcase',
  description: 'Four local bands, one stage.\n\nAll ages.',
  venue: 'Riverside Hall, 48 Mill Road',
  startsAt: '2026-06-12T22:00:00.000Z',
  capacity: 200,
  ticketsAvailable: 136,
  ticketsSold: 64,
  priceCents: 1800,
  status: 'published',
  organizer: { name: 'Riverside Events' },
};
const almostGone = { ...event, _id: 'aaaaaaaaaaaaaaaaaaaaaaa2', title: 'Pottery Workshop', ticketsAvailable: 3 };
const soldOut = { ...event, _id: 'aaaaaaaaaaaaaaaaaaaaaaa3', title: 'Late Night Jazz', ticketsAvailable: 0, priceCents: 0 };
const draft = { ...event, _id: 'aaaaaaaaaaaaaaaaaaaaaaa4', title: 'Pitch Night', status: 'draft', ticketsSold: 0 };
const order = { _id: 'o1', event, buyerName: 'Ava Patel', buyerEmail: 'ava@example.com', quantity: 2, amountCents: 3600, status: 'paid' };
const ticket = { _id: 't1', number: 1, holderName: 'Ava Patel', status: 'used', checkedInAt: '2026-06-01T14:30:00.000Z', code: 'aaaaaaaaaaaaaaaaaaaaaaa1.c2lnbmF0dXJl', qrCode: QR };
const tickets = [ticket, { ...ticket, _id: 't2', number: 2, status: 'valid' }];

const answers = {
  '/api/auth/demo-account': { account: { email: 'demo@example.com', password: 'demo-password' } },
  '/api/events': { events: [soldOut, almostGone, event] },
  [`/api/events/${event._id}`]: { event },
  '/api/orders/o1': { order, tickets },
  '/api/organizer/events': { events: [event, draft] },
  [`/api/organizer/events/${event._id}`]: { event },
  [`/api/organizer/events/${event._id}/dashboard`]: {
    event,
    stats: { capacity: 200, ticketsSold: 64, ticketsPending: 0, checkedIn: 1, revenueCents: 115200, orders: 1 },
  },
  [`/api/organizer/events/${event._id}/attendees`]: { attendees: [{ ...order, tickets }], total: 1 },
};

for (const [name, path, loggedIn] of [
  ['home', '/'],
  ['event', `/events/${event._id}`],
  ['order', '/orders/o1?token=x'],
  ['login', '/login'],
  ['register', '/register'],
  ['my-events', '/organizer', true],
  ['dashboard', `/organizer/events/${event._id}`, true],
  ['edit-event', `/organizer/events/${event._id}/edit`, true],
]) {
  test(`TC-49 the ${name} page looks the same`, async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    await page.route('**/api/**', (route) => {
      const { pathname } = new URL(route.request().url());
      const user = loggedIn ? { name: 'Riverside Events' } : null;
      return route.fulfill({ json: pathname === '/api/auth/me' ? { user } : answers[pathname] });
    });
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Loading')).toHaveCount(0);
    await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true });
  });
}
