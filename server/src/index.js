import { config } from './config.js';
import { connectToDatabase } from './db.js';
import { createApp } from './app.js';

// Connect first: if the database is unreachable, crash now with a clear error
// instead of starting a server that fails on every request.
await connectToDatabase(config.mongoUri);

const app = createApp();

app.listen(config.port, () => {
  console.log(`API running on http://localhost:${config.port}`);
});
