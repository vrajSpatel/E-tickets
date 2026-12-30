import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import { HttpError } from '../utils/httpError.js';

// Rate limits count requests per IP address in a time window. Once the limit is
// reached, more requests get 429 Too Many Requests until the window ends.
// Counts are kept in memory: they reset when the server restarts (see incomplete.md).

const MINUTE = 60 * 1000;

function createLimiter({ minutes, limit, message, ...options }) {
  return rateLimit({
    windowMs: minutes * MINUTE,
    limit,
    // Send the standard RateLimit headers (requests left, seconds until reset),
    // not the older X-RateLimit-* ones. Retry-After is added to every 429.
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // Pass the 429 to our error handler, so it has the same { error } shape as every other error.
    handler: (req, res, next) => next(new HttpError(429, message)),
    ...options,
  });
}

// Login: 10 failed attempts per 15 minutes. Successful logins aren't counted, so an
// organizer who knows their password is never locked out, but guessing passwords is slowed to a crawl.
export const loginLimiter = createLimiter({
  minutes: 15,
  limit: 10,
  skipSuccessfulRequests: true,
  message: 'Too many failed login attempts. Please wait 15 minutes and try again.',
});

// Registering hashes a password with bcrypt, which is slow on purpose, so it's limited too.
export const registerLimiter = createLimiter({
  minutes: 60,
  limit: 5,
  message: 'Too many sign-ups from your network. Please try again later.',
});

// Buying: far more than a real buyer needs, but it stops a script from reserving
// every ticket of an event or flooding inboxes with ticket emails.
export const purchaseLimiter = createLimiter({
  minutes: 15,
  limit: config.purchaseLimit,
  message: 'Too many orders from your network. Please wait a few minutes and try again.',
});
