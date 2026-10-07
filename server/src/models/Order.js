import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    buyerName: { type: String, required: true, trim: true },
    buyerEmail: { type: String, required: true, lowercase: true, trim: true },
    quantity: { type: Number, required: true, min: 1, max: 5 },
    // Copied from the event at purchase time, so later price changes don't affect this order
    amountCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    status: { type: String, enum: ['pending', 'paid', 'cancelled'], default: 'pending' },
    // Random secret in the buyer's confirmation link. Order ids are predictable
    // (they're mostly a timestamp and a counter), so the id alone can't protect the tickets.
    accessToken: { type: String, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(doc, ret) {
        delete ret.accessToken;
        return ret;
      },
    },
  },
);

orderSchema.index({ event: 1 });

export const Order = mongoose.model('Order', orderSchema);
