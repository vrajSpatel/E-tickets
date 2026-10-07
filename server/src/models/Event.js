import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    venue: { type: String, required: true, trim: true },
    startsAt: { type: Date, required: true },
    capacity: { type: Number, required: true, min: 1 },
    // Counts down as tickets are reserved. Only ever changed with atomic $inc updates,
    // never by reading it, changing it in JavaScript and saving it back.
    ticketsAvailable: { type: Number, required: true, min: 0 },
    // Money is stored as a whole number of cents, because floats can't represent
    // amounts like 0.10 exactly (0.1 + 0.2 !== 0.3 in JavaScript).
    priceCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false },
  },
);

// Not stored: always worked out from the two stored numbers, so it can't get out of sync.
eventSchema.virtual('ticketsSold').get(function () {
  return this.capacity - this.ticketsAvailable;
});

// Public list: "published events from now on, soonest first"
eventSchema.index({ status: 1, startsAt: 1 });
// Organizer list: "my events, newest date first"
eventSchema.index({ organizer: 1, startsAt: -1 });

export const Event = mongoose.model('Event', eventSchema);
