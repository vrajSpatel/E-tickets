import { test, expect } from '../fixtures.js';
import { CheckInPage } from '../pages/CheckInPage.js';

test('TC-26 a ticket works once', async ({ organizerPage: page, organizer }) => {
  const event = await organizer.createEvent();
  const { codes } = await organizer.sell(event);
  const door = new CheckInPage(page);
  await door.open(event);

  await door.checkIn(codes[0]);
  await expect(door.result).toContainText('Valid — checked in');
  await expect(door.result).toContainText('Ben Buyer');

  await page.getByRole('button', { name: 'Scan next ticket' }).click();
  await door.checkIn(codes[0]);
  await expect(door.result).toContainText('Already used at');
});

test('TC-27 a changed code is refused', async ({ organizerPage: page, organizer }) => {
  const event = await organizer.createEvent();
  const { codes } = await organizer.sell(event);
  const door = new CheckInPage(page);
  await door.open(event);

  const [id, signature] = codes[0].split('.');
  await door.checkIn(`${id}.${signature[0] === 'A' ? 'B' : 'A'}${signature.slice(1)}`);

  await expect(door.result).toContainText('Invalid ticket');
});

test('TC-28 a ticket for another event is refused', async ({ organizerPage: page, organizer }) => {
  const { codes } = await organizer.sell(await organizer.createEvent());
  const door = new CheckInPage(page);
  await door.open(await organizer.createEvent());
  await door.checkIn(codes[0]);

  await expect(door.result).toContainText('Invalid ticket');
});

test('TC-29 a lost connection never leaves the last green result on screen', async ({
  organizerPage: page,
  organizer,
}) => {
  const event = await organizer.createEvent();
  const { codes } = await organizer.sell(event, { quantity: 2 });
  const door = new CheckInPage(page);
  await door.open(event);
  await door.checkIn(codes[0]);
  await expect(door.result).toContainText('Valid — checked in');

  await page.route('**/api/organizer/checkin', (route) => route.abort());
  await door.checkIn(codes[1]);

  await expect(door.error).toContainText("Can't reach the server");
  await expect(door.result).toHaveCount(0);
  await expect(door.code).toHaveValue(codes[1]);
});
