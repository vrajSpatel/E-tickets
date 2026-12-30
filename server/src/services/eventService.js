import { Event } from '../models/Event.js';
import { countTickets } from '../utils/format.js';
import { HttpError } from '../utils/httpError.js';

// Applies an organizer's edits to one of their events.
// Capacity is the tricky part: tickets may be selling while the organizer edits, so
// capacity and ticketsAvailable must change together, in one atomic database update.
export async function updateEvent(eventId, organizerId, changes) {
  const event = await Event.findOne({ _id: eventId, organizer: organizerId });
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }

  const { capacity, ...otherChanges } = changes;
  const filter = { _id: eventId, organizer: organizerId };
  const update = { $set: otherChanges };

  if (capacity !== undefined && capacity !== event.capacity) {
    const difference = capacity - event.capacity; // negative when lowering capacity
    // Only match if the capacity is still what we just read (nobody else edited it),
    // and, when lowering it, there are enough unsold tickets to take away.
    filter.capacity = event.capacity;
    filter.ticketsAvailable = { $gte: -difference };
    update.$inc = { capacity: difference, ticketsAvailable: difference };
  }

  const updated = await Event.findOneAndUpdate(filter, update, { returnDocument: 'after' });
  if (updated) {
    return updated;
  }

  // The filter didn't match: work out why, so the organizer gets a useful message.
  const current = await Event.findById(eventId);
  if (!current) {
    throw new HttpError(404, 'Event not found');
  }
  if (capacity < current.ticketsSold) {
    const message = `Capacity can't be lower than the ${countTickets(current.ticketsSold)} already sold`;
    throw new HttpError(409, message, { capacity: [message] });
  }
  throw new HttpError(409, 'This event was just changed somewhere else. Reload the page and try again.');
}
