import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    number: { type: Number, required: true }, // 1, 2, 3... within its order
    holderName: { type: String, required: true, trim: true },
    status: { type: String, enum: ['valid', 'used'], default: 'valid' },
    checkedInAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: { versionKey: false },
  },
);

// Safety net for fulfillOrder: the database refuses a second "ticket 1 of order X",
// so duplicate tickets are impossible even if the code had a bug.
ticketSchema.index({ order: 1, number: 1 }, { unique: true });
// Serves "all tickets of an event" and "checked-in tickets of an event" (dashboard counts):
// a query on just the first field of a compound index can use it too.
ticketSchema.index({ event: 1, status: 1 });

export const Ticket = mongoose.model('Ticket', ticketSchema);
