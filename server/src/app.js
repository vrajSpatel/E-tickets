import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { config } from './config.js';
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

  // In production the app runs behind the hosting platform's proxy (Render, Railway...).
  // Trusting that one hop makes req.ip the visitor's address instead of the proxy's,
  // which the rate limits need to count each visitor separately.
  if (config.isProduction) {
    app.set('trust proxy', 1);
  }

  // Security headers on every response: no MIME sniffing, no framing by other sites,
  // HTTPS-only once visited (HSTS), no X-Powered-By, and a Content Security Policy.
  // The CSP is helmet's default plus what the QR scanner needs: its decoder is
  // WebAssembly ('wasm-unsafe-eval') and the .wasm file is downloaded from jsDelivr.
  // The CSP only matters for pages Express serves (the built app in production);
  // in development the pages come from Vite.
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          scriptSrc: ["'self'", "'wasm-unsafe-eval'"],
          connectSrc: ["'self'", 'https://fastly.jsdelivr.net'],
        },
      },
    }),
  );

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
