import { config } from './config.js';
import { connectToDatabase } from './db.js';
import { createApp } from './app.js';
import { logger } from './logger.js';
import { shutDown } from './shutdown.js';

const app = createApp();

// Listen before connecting: while the database is unreachable the process is alive but
// not ready, which is what /healthz and /readyz report.
// Express 5 passes startup errors (like EADDRINUSE: the port is already taken) to this
// callback instead of throwing them, so check for one before saying we're running.
const server = app.listen(config.port, (error) => {
  if (error) {
    logger.fatal(`could not start the API on port ${config.port}: ${error.code ?? error.message}`);
    process.exit(1);
  }
  logger.info(`API running on http://localhost:${config.port}`);
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, async () => {
    await shutDown(server, config.shutdownDelayMs);
    process.exit(0);
  });
}

try {
  await connectToDatabase(config.mongoUri);
} catch (err) {
  logger.fatal({ err }, 'could not connect to MongoDB');
  process.exit(1);
}
