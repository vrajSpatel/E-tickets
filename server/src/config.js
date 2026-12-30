import { z } from 'zod';

// All settings come from environment variables (server/.env in development).
// Reading them in one place means the rest of the code never touches process.env.
// They're checked with Zod at startup: a missing or weak setting stops the server
// right away with a clear message, instead of failing later in some unrelated request.

// Secrets get no default, and must be long enough to be hard to guess.
const secret = z
  .string('is missing (copy server/.env.example to server/.env)')
  .min(32, 'must be at least 32 characters (see .env.example for a command that makes one)');

const envSchema = z
  .object({
    PORT: z.coerce.number('must be a number').int().min(1).max(65535).default(4000),
    MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/event-ticketing'),
    NODE_ENV: z
      .enum(['development', 'production', 'test'], 'must be development, production or test')
      .default('development'),
    JWT_SECRET: secret,
    QR_SECRET: secret,
    // Without a trailing slash, so links can be built as `${appUrl}/orders/...`
    APP_URL: z
      .url('must be a full address, like http://localhost:5173')
      .default('http://localhost:5173')
      .transform((url) => url.replace(/\/+$/, '')),
    EMAIL_FROM: z.string().default('Event Ticketing <tickets@example.com>'),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number('must be a number').int().default(587),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    // "true"/"false" (also 1/0, yes/no), turned into a real boolean. A plain
    // `if (process.env.DEMO_MODE)` would be true even for the string "false".
    DEMO_MODE: z.stringbool('must be true or false').default(false),
    // Off in tests and load tests, which would otherwise send thousands of emails
    EMAIL_ENABLED: z.stringbool('must be true or false').default(true),
    // Orders allowed per IP address every 15 minutes
    PURCHASE_LIMIT: z.coerce.number('must be a number').int().min(1).default(20),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']).default('info'),
    // How long to keep serving after SIGTERM (see shutdown.js)
    SHUTDOWN_DELAY_MS: z.coerce.number('must be a number').int().min(0).default(0),
  })
  // The placeholder secrets from .env.example let a fresh clone run straight away
  // in development. In production they would be public knowledge, so refuse them.
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    for (const name of ['JWT_SECRET', 'QR_SECRET']) {
      if (env[name].startsWith('change-me')) {
        ctx.addIssue({ code: 'custom', path: [name], message: 'still has the placeholder from .env.example' });
      }
    }
  });

// Empty values (like `SMTP_HOST=` in .env) count as "not set", so the defaults apply.
const setVariables = Object.fromEntries(
  Object.entries(process.env).filter(([, value]) => value !== ''),
);

const result = envSchema.safeParse(setVariables);
if (!result.success) {
  console.error('Invalid environment variables (check server/.env):');
  for (const issue of result.error.issues) {
    console.error(`  ${issue.path.join('.')} ${issue.message}`);
  }
  process.exit(1);
}

const env = result.data;

export const config = {
  port: env.PORT,
  mongoUri: env.MONGODB_URI,
  isProduction: env.NODE_ENV === 'production',
  // Everywhere but development, Express serves the built React app itself
  servesClient: env.NODE_ENV !== 'development',
  jwtSecret: env.JWT_SECRET,
  qrSecret: env.QR_SECRET,
  // The site's public address, used to build links in emails
  appUrl: env.APP_URL,
  email: {
    enabled: env.EMAIL_ENABLED,
    from: env.EMAIL_FROM,
    // When SMTP_HOST is not set, a free Ethereal test inbox is used (see emailService.js)
    smtpHost: env.SMTP_HOST,
    smtpPort: env.SMTP_PORT,
    smtpUser: env.SMTP_USER,
    smtpPass: env.SMTP_PASS,
  },
  // Offer the demo organizer's login on the login page (see utils/demoAccount.js)
  demoMode: env.DEMO_MODE,
  purchaseLimit: env.PURCHASE_LIMIT,
  logLevel: env.LOG_LEVEL,
  shutdownDelayMs: env.SHUTDOWN_DELAY_MS,
};
