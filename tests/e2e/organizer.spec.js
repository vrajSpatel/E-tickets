import { test, expect } from '../fixtures.js';
import { buildEvent } from '../factories.js';
import { EventFormPage } from '../pages/EventFormPage.js';

test('TC-21 a new event is a draft until it is published', async ({ organizerPage: page }) => {
  const { title } = buildEvent();
  const form = new EventFormPage(page);
  await page.goto('/organizer/events/new');
  await form.fill({ title, venue: 'Barn', startsAt: '2040-06-01T19:30', capacity: '50', price: '12.50' });
  await form.create.click();

  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.getByText('Draft')).toBeVisible();
  await expect(page.getByText('Fri, Jun 1, 2040, 7:30 PM')).toBeVisible();

  await page.getByRole('link', { name: 'My events' }).first().click();
  await page.getByRole('button', { name: 'Publish' }).click();
  await expect(page.getByText('Published')).toBeVisible();

  await page.getByRole('link', { name: title }).click();
  await page.getByRole('link', { name: 'Public page' }).click();
  await expect(page.getByText('$12.50').first()).toBeVisible();
});

test('TC-22 editing an event changes its public page', async ({ organizerPage: page, organizer }) => {
  const event = await organizer.createEvent();
  const form = new EventFormPage(page);
  await page.goto(`/organizer/events/${event._id}/edit`);
  await expect(form.title).toHaveValue(event.title);
  await form.venue.fill('Bigger hall');
  await form.price.fill('0');
  await form.save.click();
  await expect(page).toHaveURL(`/organizer/events/${event._id}`);

  await page.goto(`/events/${event._id}`);
  await expect(page.getByText('Bigger hall')).toBeVisible();
  await expect(page.getByText('Free').first()).toBeVisible();
});

test('TC-23 capacity cannot go below the tickets sold', async ({ organizerPage: page, organizer }) => {
  const event = await organizer.createEvent({ capacity: 10 });
  const form = new EventFormPage(page);
  await page.goto(`/organizer/events/${event._id}/edit`);
  await expect(form.capacity).toHaveValue('10');
  await organizer.sell(event, { quantity: 4 });

  await form.capacity.fill('3');
  await form.save.click();

  await expect(page.getByRole('alert')).toHaveText("Capacity can't be lower than the 4 tickets already sold");
});

test('TC-24 the dashboard counts sales and finds attendees', async ({ organizerPage: page, organizer }) => {
  const event = await organizer.createEvent({ capacity: 20, priceCents: 1000 });
  await organizer.sell(event, { quantity: 3, buyerName: 'Ana Silva' });
  await organizer.sell(event, { quantity: 1, buyerName: 'Raj Mehta' });
  await page.goto(`/organizer/events/${event._id}`);

  await expect(page.getByRole('progressbar', { name: 'Tickets sold' })).toHaveAttribute('aria-valuenow', '4');
  await expect(page.getByText('$40.00')).toBeVisible();

  await page.getByLabel('Search attendees').fill('silva');
  await expect(page.getByText('Raj Mehta')).toHaveCount(0);
  await expect(page.getByText('Ana Silva')).toBeVisible();
});

test('TC-25 unpublishing hides the event from buyers', async ({ organizerPage: page, organizer }) => {
  const event = await organizer.createEvent();
  await page.goto('/organizer');
  await page.getByRole('button', { name: 'Unpublish' }).click();
  await expect(page.getByText('Draft')).toBeVisible();

  await page.goto(`/events/${event._id}`);
  await expect(page.getByRole('heading', { name: 'Event not found' })).toBeVisible();
});
