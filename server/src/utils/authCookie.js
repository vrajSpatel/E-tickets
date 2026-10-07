import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export const AUTH_COOKIE = 'token';
const SESSION_DAYS = 7;

const cookieOptions = {
  httpOnly: true, // JavaScript in the browser can't read it, so an XSS bug can't steal it
  sameSite: 'lax', // not sent on requests started by other sites (CSRF protection)
  secure: config.isProduction, // HTTPS only in production (localhost is plain HTTP)
  path: '/',
};

// Log the user in: sign a JWT with their id and store it in an httpOnly cookie.
export function setAuthCookie(res, userId) {
  const token = jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: `${SESSION_DAYS}d` });
  res.cookie(AUTH_COOKIE, token, {
    ...cookieOptions,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, cookieOptions);
}

// Returns the user id stored in the token, or null if the token is invalid, tampered with or expired.
// Only HS256 (what jwt.sign uses by default) is accepted, so a token can't pick a weaker algorithm.
export function readUserIdFromToken(token) {
  try {
    return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }).sub;
  } catch {
    return null;
  }
}
