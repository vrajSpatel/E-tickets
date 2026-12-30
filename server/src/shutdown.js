import { setTimeout as sleep } from 'node:timers/promises';
import mongoose from 'mongoose';
import { logger } from './logger.js';

let shuttingDown = false;

export function isShuttingDown() {
  return shuttingDown;
}

// Kubernetes sends SIGTERM and, at the same moment, starts removing the pod from the
// Service. That removal takes a second or two to reach every node, so keep answering
// for a short while before refusing new connections.
export async function shutDown(server, delayMs) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info('shutting down');

  await sleep(delayMs);
  await new Promise((resolve) => server.close(resolve)); // waits for requests in progress
  await mongoose.disconnect();
  logger.info('shutdown complete');
}
