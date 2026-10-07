// All settings come from environment variables (server/.env in development).
// Reading them in one place means the rest of the code never touches process.env.

// Secrets get no default: if one is missing, crash at startup with a clear message.
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. Copy server/.env.example to server/.env.`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/event-ticketing',
  isProduction: process.env.NODE_ENV === 'production',
  jwtSecret: required('JWT_SECRET'),
  qrSecret: required('QR_SECRET'),
  // The site's public address, used to build links in emails
  appUrl: process.env.APP_URL || 'http://localhost:5173',
  email: {
    from: process.env.EMAIL_FROM || 'Event Ticketing <tickets@example.com>',
    // When SMTP_HOST is empty, a free Ethereal test inbox is used (see emailService.js)
    smtpHost: process.env.SMTP_HOST,
    smtpPort: Number(process.env.SMTP_PORT) || 587,
    smtpUser: process.env.SMTP_USER,
    smtpPass: process.env.SMTP_PASS,
  },
};
