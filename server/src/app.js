import path from 'node:path';
import { fileURLToPath } from 'node:url';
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

// The built React app (`npm run build` writes it to client/dist)
const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));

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

  // In production, Express also serves the built React app, so the pages and the API
  // share one origin. In development, Vite serves the pages instead (with hot reload).
  if (config.isProduction) {
    app.use(express.static(clientDist));
    // Any other GET (like /events/123 opened directly) gets index.html, and React Router
    // shows the right page in the browser. '/{*path}' matches every path, including '/'.
    app.get('/{*path}', (req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use(errorHandler);

  return app;
}
