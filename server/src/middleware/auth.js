import { User } from '../models/User.js';
import { AUTH_COOKIE, readUserIdFromToken } from '../utils/authCookie.js';
import { HttpError } from '../utils/httpError.js';

// Returns the logged-in user for this request, or null if there's no valid login cookie.
export async function getCurrentUser(req) {
  const token = req.cookies[AUTH_COOKIE];
  if (!token) return null;

  const userId = readUserIdFromToken(token);
  if (!userId) return null;

  // Look the user up, so a deleted account can't keep using an old token.
  return User.findById(userId);
}

// Route middleware: only lets logged-in organizers through, and puts them on req.user.
export async function requireAuth(req, res, next) {
  const user = await getCurrentUser(req);
  if (!user) {
    throw new HttpError(401, 'Please log in to continue');
  }
  req.user = user;
  next();
}
