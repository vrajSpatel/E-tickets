import { Router } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { User } from '../models/User.js';
import { validate } from '../middleware/validate.js';
import { getCurrentUser } from '../middleware/auth.js';
import { loginLimiter, registerLimiter } from '../middleware/rateLimit.js';
import { setAuthCookie, clearAuthCookie } from '../utils/authCookie.js';
import { HttpError } from '../utils/httpError.js';
import { emailSchema } from '../utils/schemas.js';
import { DEMO_ACCOUNT } from '../utils/demoAccount.js';
import { config } from '../config.js';

const router = Router();

// bcrypt work factor: each +1 doubles the time to hash (and to brute-force). 12 takes ~0.2s.
const BCRYPT_ROUNDS = 12;

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
  email: emailSchema,
  // bcrypt only uses the first 72 bytes of a password, so longer ones are rejected
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .refine((password) => Buffer.byteLength(password) <= 72, 'Password is too long'),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

// POST /api/auth/register: create an organizer account and log them in
router.post('/register', registerLimiter, validate(registerSchema), async (req, res) => {
  const { name, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (err) {
    // 11000 = MongoDB duplicate key error from the unique index on email
    if (err.code === 11000) {
      throw new HttpError(409, 'An account with this email already exists');
    }
    throw err;
  }

  setAuthCookie(res, user.id);
  res.status(201).json({ user });
});

// POST /api/auth/login
router.post('/login', loginLimiter, validate(loginSchema), async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  const passwordMatches = user && (await bcrypt.compare(password, user.passwordHash));

  // Same message whether the email or the password was wrong, so attackers
  // can't use the login form to find out which emails have accounts.
  if (!passwordMatches) {
    throw new HttpError(401, 'Incorrect email or password');
  }

  setAuthCookie(res, user.id);
  res.json({ user });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.sendStatus(204);
});

// GET /api/auth/me: who is logged in? Returns { user: null } when nobody is,
// so the client can check on page load without triggering an error.
router.get('/me', async (req, res) => {
  const user = await getCurrentUser(req);
  res.json({ user });
});

// GET /api/auth/demo-account: the demo organizer's login details when DEMO_MODE=true,
// otherwise { account: null }. The login page uses it to show a "Use demo account" button.
router.get('/demo-account', (req, res) => {
  const account = config.demoMode ? { email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password } : null;
  res.json({ account });
});

export default router;
