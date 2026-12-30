import { setTimeout as sleep } from 'node:timers/promises';
import mongoose from 'mongoose';
import { logger } from './logger.js';

const MAX_DELAY_MS = 10_000;

// Tries to connect, waiting twice as long after each failure (0.5s, 1s, 2s... up to 10s).
// Once connected, the MongoDB driver reconnects by itself, and requests that arrive while the
// database is away wait up to 30 seconds for it (the driver's serverSelectionTimeoutMS).
export async function connectToDatabase(uri, { attempts = 10, firstDelayMs = 500 } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      await mongoose.connect(uri);
      logger.info({ database: mongoose.connection.name }, 'connected to MongoDB');
      return;
    } catch (err) {
      if (attempt >= attempts) throw err;
      const delay = Math.min(firstDelayMs * 2 ** (attempt - 1), MAX_DELAY_MS);
      logger.warn({ attempt, delay, reason: err.message }, 'MongoDB not reachable, retrying');
      await sleep(delay);
    }
  }
}

export function isDatabaseConnected() {
  // readyState 1 means "connected" (0 = disconnected, 2 = connecting, 3 = disconnecting)
  return mongoose.connection.readyState === 1;
}
