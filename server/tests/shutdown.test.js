import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectToDatabase } from '../src/db.js';
import { Event } from '../src/models/Event.js';
import { shutDown } from '../src/shutdown.js';

test('shutdown finishes requests in progress and refuses new ones', async () => {
  const mongo = await MongoMemoryServer.create();
  await connectToDatabase(mongo.getUri());
  const server = createApp().listen(0);
  const url = `http://127.0.0.1:${server.address().port}`;
  expect((await fetch(`${url}/readyz`)).status).toBe(200);

  // Make the event list take a second
  Event.schema.pre('find', () => new Promise((resolve) => setTimeout(resolve, 1000)));
  const slowRequest = fetch(`${url}/api/events`);
  const stopped = shutDown(server, 300);

  // Still answering during the delay, but no longer asking for traffic
  expect((await fetch(`${url}/readyz`)).status).toBe(503);
  expect((await slowRequest).status).toBe(200);

  await stopped;
  expect(mongoose.connection.readyState).toBe(0);
  await expect(fetch(`${url}/healthz`)).rejects.toThrow();
  await mongo.stop();
});
