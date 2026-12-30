import { randomInt, randomUUID } from 'node:crypto';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export const inMinutes = (minutes) => new Date(Date.now() + minutes * MINUTE).toISOString();
export const inDays = (days) => new Date(Date.now() + days * DAY).toISOString();

// The rate limits count per address, so every test gets its own
export const randomIp = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

export function buildUser(overrides) {
  return {
    name: 'Olivia Organizer',
    email: `olivia-${randomUUID()}@example.com`,
    password: 'correct-horse',
    ...overrides,
  };
}

export function buildEvent(overrides) {
  return {
    title: `Test show ${randomUUID().slice(0, 8)}`,
    description: 'A show for testing.',
    venue: 'Test hall',
    startsAt: inDays(30),
    capacity: 20,
    priceCents: 1500,
    ...overrides,
  };
}

export function buildOrder(event, overrides) {
  return {
    eventId: event._id,
    buyerName: 'Ben Buyer',
    buyerEmail: 'ben@example.com',
    quantity: 1,
    ...overrides,
  };
}
