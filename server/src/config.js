// All settings come from environment variables (server/.env in development).
// Reading them in one place means the rest of the code never touches process.env.
export const config = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/event-ticketing',
  isProduction: process.env.NODE_ENV === 'production',
};
