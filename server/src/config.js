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
};
