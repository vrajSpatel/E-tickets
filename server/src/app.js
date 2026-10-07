import express from 'express';
import cookieParser from 'cookie-parser';
import healthRoutes from './routes/health.js';
import authRoutes from './routes/auth.js';
import eventRoutes from './routes/events.js';
import organizerEventRoutes from './routes/organizerEvents.js';
import orderRoutes from './routes/orders.js';
import checkInRoutes from './routes/checkin.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

// Builds the Express app without starting it, so tests can use it too.
export function createApp() {
  const app = express();

  // Parse JSON request bodies into req.body
  app.use(express.json());
  // Parse the Cookie header into req.cookies (the login token lives there)
  app.use(cookieParser());

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/organizer/events', organizerEventRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/organizer/checkin', checkInRoutes);

  app.use('/api', notFound);
  app.use(errorHandler);

  return app;
}
