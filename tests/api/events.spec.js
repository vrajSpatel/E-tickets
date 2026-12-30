import { test, expect } from '../fixtures.js';
import { buildEvent, inDays, inMinutes } from '../factories.js';

const ID = '000000000000000000000000';

for (const [method, path] of [
  ['GET', '/api/organizer/events'],
  ['POST', '/api/organizer/events'],
  ['GET', `/api/organizer/events/${ID}`],
  ['PATCH', `/api/organizer/events/${ID}`],
  ['PATCH', `/api/organizer/events/${ID}/status`],
  ['GET', `/api/organizer/events/${ID}/dashboard`],
  ['GET', `/api/organizer/events/${ID}/attendees`],
  ['POST', '/api/organizer/checkin'],
]) {
  test(`TC-36 ${method} ${path} needs a login`, async ({ request }) => {
    const res = await request.fetch(path, { method });
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'Please log in to continue' });
  });
}

// 404 rather than 403, so nobody can find out which event ids exist
test("TC-37 another organizer's event looks like it does not exist", async ({ organizer, otherOrganizer }) => {
  const event = await organizer.createEvent();
  const { codes } = await organizer.sell(event);
  const { request } = otherOrganizer;
  const url = `/api/organizer/events/${event._id}`;

  const answers = [
    await request.get(url),
    await request.get(`${url}/dashboard`),
    await request.get(`${url}/attendees`),
    await request.patch(url, { data: { title: 'Mine now' } }),
    await request.patch(`${url}/status`, { data: { status: 'draft' } }),
    await request.post('/api/organizer/checkin', { data: { eventId: event._id, code: codes[0] } }),
  ];
  expect(answers.map((res) => res.status())).toEqual([404, 404, 404, 404, 404, 404]);
});

for (const [field, value] of [
  ['title', ''],
  ['title', 'x'.repeat(121)],
  ['venue', '  '],
  ['startsAt', 'tomorrow'],
  ['startsAt', inMinutes(-1)],
  ['capacity', 0],
  ['capacity', 1.5],
  ['capacity', '20'],
  ['priceCents', -1],
  ['priceCents', 10.5],
]) {
  test(`TC-38 an event with ${field} ${JSON.stringify(value).slice(0, 12)} is refused`, async ({ organizer }) => {
    const res = await organizer.request.post('/api/organizer/events', { data: buildEvent({ [field]: value }) });
    expect(res.status()).toBe(400);
    expect(Object.keys((await res.json()).fields)).toEqual([field]);
  });
}

test('TC-39 the public list has at most 50 events and no drafts', async ({ organizer }) => {
  await Promise.all(Array.from({ length: 51 }, () => organizer.createEvent({ startsAt: inDays(300) })));

  const { events } = await (await organizer.request.get('/api/events')).json();
  expect(events).toHaveLength(50);
  expect(events.every((event) => event.status === 'published')).toBe(true);
  expect(events.map((event) => event.startsAt)).toEqual(events.map((event) => event.startsAt).sort());
});

test('TC-40 raising the capacity adds tickets', async ({ organizer }) => {
  const event = await organizer.createEvent({ capacity: 5 });
  await organizer.sell(event, { quantity: 2 });

  const updated = await organizer.update(event._id, { capacity: 8 });
  expect(updated).toMatchObject({ capacity: 8, ticketsAvailable: 6, ticketsSold: 2 });
});

test('TC-41 bad requests get a 4xx, never a 500', async ({ request }) => {
  const brokenJson = await request.post('/api/orders', {
    headers: { 'Content-Type': 'application/json' },
    data: Buffer.from('{"eventId":'),
  });
  expect(brokenJson.status()).toBe(400);
  expect((await request.get('/api/events/not-an-id')).status()).toBe(404);
  expect((await request.get('/api/nothing')).status()).toBe(404);
});
