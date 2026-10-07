import express from 'express';
import healthRoutes from './routes/health.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

// Builds the Express app without starting it, so tests can use it too.
export function createApp() {
  const app = express();

  // Parse JSON request bodies into req.body
  app.use(express.json());

  app.use('/api/health', healthRoutes);

  app.use('/api', notFound);
  app.use(errorHandler);

  return app;
}
