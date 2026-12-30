import { test, expect } from '../fixtures.js';
import { buildOrder } from '../factories.js';

for (const [field, value] of [
  ['quantity', 0],
  ['quantity', 6],
  ['quantity', '2'],
  ['buyerName', ' '],
  ['buyerEmail', 'ben@'],
  ['eventId', { $ne: null }],
]) {
  test(`TC-42 an order with ${field} ${JSON.stringify(value)} is refused`, async ({ request, organizer }) => {
    const event = await organizer.createEvent();
    const res = await request.post('/api/orders', { data: buildOrder(event, { [field]: value }) });

    expect(res.status()).toBe(400);
    expect(Object.keys((await res.json()).fields)).toEqual([field]);
  });
}

test('TC-43 a draft cannot be bought', async ({ request, organizer }) => {
  const res = await request.post('/api/orders', { data: buildOrder(await organizer.createDraft()) });
  expect(res.status()).toBe(404);
});

test('TC-44 20 buyers racing for 5 tickets: exactly 5 get one', async ({ request, organizer }) => {
  const event = await organizer.createEvent({ capacity: 5 });
  const answers = await Promise.all(
    Array.from({ length: 20 }, () => request.post('/api/orders', { data: buildOrder(event) })),
  );

  const statuses = answers.map((res) => res.status());
  expect(statuses.filter((status) => status === 201)).toHaveLength(5);
  expect(statuses.filter((status) => status === 409)).toHaveLength(15);
});

test('TC-45 two scanners at the same moment let one person in', async ({ request, organizer }) => {
  const event = await organizer.createEvent();
  const { codes } = await organizer.sell(event);
  const scan = async () => {
    const res = await request.post('/api/organizer/checkin', { data: { eventId: event._id, code: codes[0] } });
    return (await res.json()).result;
  };

  expect((await Promise.all([scan(), scan()])).sort()).toEqual(['used', 'valid']);
});

test('TC-46 the attendee list never contains the secret order link', async ({ request, organizer }) => {
  const event = await organizer.createEvent();
  await organizer.sell(event);

  const body = await (await request.get(`/api/organizer/events/${event._id}/attendees`)).text();
  expect(body).toContain('ben@example.com');
  expect(body).not.toContain('accessToken');
});
