import mongoose from 'mongoose';

export async function connectToDatabase(uri) {
  await mongoose.connect(uri);
  console.log(`Connected to MongoDB (${mongoose.connection.name})`);
}

export function isDatabaseConnected() {
  // readyState 1 means "connected" (0 = disconnected, 2 = connecting, 3 = disconnecting)
  return mongoose.connection.readyState === 1;
}
