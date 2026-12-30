import { test, expect } from '../fixtures.js';
import { inMinutes } from '../factories.js';
import { EventPage } from '../pages/EventPage.js';

test('TC-09 the home page lists published events, soonest first', async ({ page, organizer }) => {
  const later = await organizer.createEvent({ startsAt: inMinutes(20) });
  const sooner = await organizer.createEvent({ startsAt: inMinutes(10) });
  const draft = await organizer.createDraft({ startsAt: inMinutes(10) });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: later.title })).toBeVisible();
  await expect(page.getByRole('heading', { name: draft.title })).toHaveCount(0);

  const titles = await page.getByRole('heading', { level: 2 }).allTextContents();
  expect(titles.indexOf(sooner.title)).toBeLessThan(titles.indexOf(later.title));
});

test('TC-10 the total follows the quantity, up to 5 tickets', async ({ page, organizer }) => {
  const eventPage = new EventPage(page);
  await eventPage.open(await organizer.createEvent({ priceCents: 1999 }));

  await expect(eventPage.quantity.locator('option')).toHaveText(['1', '2', '3', '4', '5']);
  await eventPage.quantity.selectOption('3');
  await expect(page.getByText('$59.97')).toBeVisible();
});

test('TC-11 buying 2 tickets shows 2 QR codes', async ({ page, organizer }) => {
  const event = await organizer.createEvent();
  const eventPage = new EventPage(page);
  await eventPage.open(event);
  await eventPage.buy({ quantity: 2 });

  await expect(page.getByRole('heading', { name: "You're going!" })).toBeVisible();
  await expect(page.getByRole('img', { name: /QR code for ticket/ })).toHaveCount(2);
  await expect(page.getByText('$30.00')).toBeVisible();
});

test('TC-12 the quantity stops at the tickets that are left', async ({ page, organizer }) => {
  const eventPage = new EventPage(page);
  await eventPage.open(await organizer.createEvent({ capacity: 2 }));

  await expect(page.getByText('2 left')).toBeVisible();
  await expect(eventPage.quantity.locator('option')).toHaveCount(2);
});

test('TC-13 a sold-out event cannot be bought', async ({ page, organizer }) => {
  const event = await organizer.createEvent({ capacity: 1 });
  await organizer.sell(event);
  const eventPage = new EventPage(page);
  await eventPage.open(event);

  await expect(page.getByText('This event is sold out.')).toBeVisible();
  await expect(eventPage.confirm).toHaveCount(0);
});

test('TC-14 tickets that sell while the form is open: the form offers what is left', async ({ page, organizer }) => {
  const event = await organizer.createEvent({ capacity: 3 });
  const eventPage = new EventPage(page);
  await eventPage.open(event);
  await expect(eventPage.confirm).toBeVisible();
  await organizer.sell(event, { quantity: 2 });

  await eventPage.buy({ quantity: 3 });

  await expect(eventPage.error).toHaveText('Only 1 ticket left. Choose a smaller quantity.');
  await expect(eventPage.quantity.locator('option')).toHaveCount(1);
  await expect(eventPage.name).toHaveValue('Ben Buyer');
  await eventPage.confirm.click();
  await expect(page.getByRole('heading', { name: "You're going!" })).toBeVisible();
});

test('TC-15 sales close when the event starts', async ({ page, organizer }) => {
  const event = await organizer.createEvent();
  await organizer.update(event._id, { startsAt: inMinutes(-5) });
  const eventPage = new EventPage(page);
  await eventPage.open(event);

  await expect(page.getByText('Ticket sales for this event have closed.')).toBeVisible();
  await expect(eventPage.confirm).toHaveCount(0);
});

test('TC-16 tickets need the secret link', async ({ page, organizer }) => {
  const { orderId, link } = await organizer.sell(await organizer.createEvent());

  await page.goto(link);
  await expect(page.getByRole('img', { name: 'QR code for ticket 1' })).toBeVisible();

  await page.goto(`/orders/${orderId}?token=guess`);
  await expect(page.getByRole('heading', { name: 'Order not found' })).toBeVisible();
});

test('TC-17 the home page recovers from a network failure', async ({ page, organizer }) => {
  const event = await organizer.createEvent({ startsAt: inMinutes(15) });
  await page.route('**/api/events', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText("Can't reach the server");

  await page.unroute('**/api/events');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: event.title })).toBeVisible();
});

test('TC-18 a failed purchase keeps what was typed', async ({ page, organizer }) => {
  const eventPage = new EventPage(page);
  await eventPage.open(await organizer.createEvent());
  await page.route('**/api/orders', (route) => route.abort());
  await eventPage.buy({ quantity: 2, name: 'Nia' });

  await expect(eventPage.error).toContainText("Can't reach the server");
  await expect(eventPage.name).toHaveValue('Nia');
  await expect(eventPage.quantity).toHaveValue('2');
  await expect(eventPage.confirm).toBeEnabled();
});

test('TC-19 wrong addresses get a helpful page', async ({ page }) => {
  await page.goto('/nothing-here');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();

  await page.goto('/events/000000000000000000000000');
  await expect(page.getByRole('heading', { name: 'Event not found' })).toBeVisible();
});

test('TC-20 tickets can be bought with the keyboard only', async ({ page, organizer }) => {
  const eventPage = new EventPage(page);
  await eventPage.open(await organizer.createEvent());

  await eventPage.quantity.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.type('Kim');
  await page.keyboard.press('Tab');
  await page.keyboard.type('kim@example.com');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: "You're going!" })).toBeVisible();
});
