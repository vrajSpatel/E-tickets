import mongoose from 'mongoose';

// An organizer account. Buyers don't have accounts.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // unique: true creates a unique index, so the database itself rejects a second
    // account with the same email, even if two sign-ups arrive at the same moment.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      // Whenever a user is sent as JSON, leave out the password hash and Mongoose's version key.
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  },
);

export const User = mongoose.model('User', userSchema);
