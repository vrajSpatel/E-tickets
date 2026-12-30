import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectToDatabase } from '../src/db.js';
import { Event } from '../src/models/Event.js';
import { Order } from '../src/models/Order.js';
import { Ticket } from '../src/models/Ticket.js';
import { fulfillOrder } from '../src/services/orderService.js';

const app = createApp();
let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectToDatabase(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

function createEvent(tickets) {
  return Event.create({
    organizer: new mongoose.Types.ObjectId(),
    title: 'Test show',
    venue: 'Test hall',
    startsAt: new Date(Date.now() + 86_400_000),
    capacity: tickets,
    ticketsAvailable: tickets,
    priceCents: 1000,
    status: 'published',
  });
}

function buy(event, quantity = 1) {
  return request(app)
    .post('/api/orders')
    .send({ eventId: event.id, buyerName: 'Sam', buyerEmail: 'sam@example.com', quantity });
}

async function readMetric(name) {
  const { text } = await request(app).get('/metrics');
  return Number(text.match(new RegExp(`^${name} (\\d+)`, 'm'))[1]);
}

test('20 buyers racing for the last 5 tickets never oversell', async () => {
  const event = await createEvent(5);

  const responses = await Promise.all(Array.from({ length: 20 }, () => buy(event)));

  const statuses = responses.map((res) => res.status);
  expect(statuses.filter((status) => status === 201)).toHaveLength(5);
  expect(statuses.filter((status) => status === 409)).toHaveLength(15);
  expect((await Event.findById(event.id)).ticketsAvailable).toBe(0);
  expect(await Ticket.countDocuments({ event: event.id })).toBe(5);
});

test('tickets go back on sale when a purchase fails half way', async () => {
  const event = await createEvent(3);
  const create = jest.spyOn(Order, 'create').mockRejectedValueOnce(new Error('order could not be saved'));

  const res = await buy(event, 2);
  create.mockRestore();

  expect(res.status).toBe(500);
  expect((await Event.findById(event.id)).ticketsAvailable).toBe(3);
});

test('a purchase cut off before it is paid leaves no tickets behind', async () => {
  const event = await createEvent(3);
  const update = jest.spyOn(Order, 'findOneAndUpdate').mockRejectedValueOnce(new Error('connection lost'));

  const res = await buy(event, 2);
  update.mockRestore();

  expect(res.status).toBe(500);
  expect(await Ticket.countDocuments({ event: event.id })).toBe(0);
  expect((await Order.findOne({ event: event.id })).status).toBe('cancelled');
  expect((await Event.findById(event.id)).ticketsAvailable).toBe(3);
});

test('completing an order twice creates its tickets once', async () => {
  const event = await createEvent(3);
  const { body } = await buy(event, 2);

  expect((await fulfillOrder(body.orderId)).created).toBe(false);

  const tickets = await Ticket.find({ order: body.orderId }).sort('number');
  expect(tickets.map(({ number, holderName, status }) => [number, holderName, status])).toEqual([
    [1, 'Sam', 'valid'],
    [2, 'Sam', 'valid'],
  ]);
});

test('purchases, conflicts and requests are counted', async () => {
  const event = await createEvent(3);
  const before = {
    purchases: await readMetric('purchases_total'),
    sold: await readMetric('tickets_sold_total'),
    conflicts: await readMetric('purchase_conflicts_total'),
  };

  await buy(event, 3);
  await buy(event);

  expect(await readMetric('purchases_total')).toBe(before.purchases + 1);
  expect(await readMetric('tickets_sold_total')).toBe(before.sold + 3);
  expect(await readMetric('purchase_conflicts_total')).toBe(before.conflicts + 1);

  const { text } = await request(app).get('/metrics');
  expect(text).toMatch(/http_requests_total\{method="POST",route="\/api\/orders",status="409"\}/);
  expect(text).toMatch(/http_request_duration_seconds_bucket\{.*route="\/api\/orders"/);

  await request(app).get(`/api/events/${event.id}`);
  expect((await request(app).get('/metrics')).text).toContain('route="/api/events/:id"');
});

test('database errors are counted and hidden from the client', async () => {
  const before = await readMetric('db_errors_total');
  const find = jest.spyOn(Event, 'find').mockImplementationOnce(() => {
    throw new mongoose.mongo.MongoNetworkError('connection 5 to 10.0.0.7 closed');
  });

  const res = await request(app).get('/api/events');
  find.mockRestore();

  expect(res.status).toBe(500);
  expect(res.body.error).toBe('Something went wrong');
  expect(await readMetric('db_errors_total')).toBe(before + 1);
});
