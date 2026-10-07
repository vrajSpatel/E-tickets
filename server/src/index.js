import { config } from './config.js';
import { connectToDatabase } from './db.js';
import { createApp } from './app.js';

// Connect first: if the database is unreachable, crash now with a clear error
// instead of starting a server that fails on every request.
await connectToDatabase(config.mongoUri);

const app = createApp();

// Express 5 passes startup errors (like EADDRINUSE: the port is already taken) to this
// callback instead of throwing them, so check for one before saying we're running.
app.listen(config.port, (error) => {
  if (error) {
    console.error(`Could not start the API on port ${config.port}: ${error.code ?? error.message}`);
    process.exit(1);
  }
  console.log(`API running on http://localhost:${config.port}`);
});
