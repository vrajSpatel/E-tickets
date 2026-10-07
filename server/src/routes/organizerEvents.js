import { Router } from 'express';
import { z } from 'zod';
import { Event } from '../models/Event.js';
import { requireAuth } from '../middleware/auth.js';
import { parseInput, validate, validateId } from '../middleware/validate.js';
import { updateEvent } from '../services/eventService.js';
import { getEventStats, listAttendees } from '../services/dashboardService.js';
import { HttpError } from '../utils/httpError.js';

// Organizer routes. Every query includes `organizer: req.user._id`, so organizers
// can only ever see or change their own events.
const router = Router();
router.use(requireAuth);

const startsAt = z.iso.datetime('Enter a valid date and time').transform((value) => new Date(value));

const eventFields = {
  title: z.string().trim().min(1, 'Title is required').max(120, 'Title is too long'),
  description: z.string().trim().max(5000, 'Description is too long').optional(),
  venue: z.string().trim().min(1, 'Venue is required').max(200, 'Venue is too long'),
  startsAt,
  capacity: z
    .number('Enter a number')
    .int('Capacity must be a whole number')
    .min(1, 'Capacity must be at least 1')
    .max(100000, 'Capacity is too large'),
  priceCents: z
    .number('Enter a price')
    .int('Price must be in whole cents')
    .min(0, "Price can't be negative")
    .max(1000000, 'Price is too high'),
};

const createEventSchema = z.object({
  ...eventFields,
  startsAt: startsAt.refine((date) => date > new Date(), 'Start time must be in the future'),
});

// Editing: every field is optional, and only the fields sent are changed.
const updateEventSchema = z.object(eventFields).partial();

const statusSchema = z.object({
  status: z.enum(['draft', 'published']),
});

// ?search=... on the attendee list. A repeated key (?search=a&search=b) arrives
// as an array, which fails here instead of reaching the database query.
const attendeesQuerySchema = z.object({
  search: z.string().trim().max(100, 'Search is too long').default(''),
});

// GET /api/organizer/events: all of my events, drafts included
router.get('/', async (req, res) => {
  const events = await Event.find({ organizer: req.user._id }).sort({ startsAt: -1 });
  res.json({ events });
});

// POST /api/organizer/events: create a new event as a draft
router.post('/', validate(createEventSchema), async (req, res) => {
  const event = await Event.create({
    ...req.body,
    organizer: req.user._id,
    ticketsAvailable: req.body.capacity,
    status: 'draft',
  });
  res.status(201).json({ event });
});

// GET /api/organizer/events/:id
router.get('/:id', validateId, async (req, res) => {
  const event = await Event.findOne({ _id: req.params.id, organizer: req.user._id });
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }
  res.json({ event });
});

// GET /api/organizer/events/:id/dashboard: the event and its headline numbers
router.get('/:id/dashboard', validateId, async (req, res) => {
  const event = await Event.findOne({ _id: req.params.id, organizer: req.user._id });
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }
  res.json({ event, stats: await getEventStats(event) });
});

// GET /api/organizer/events/:id/attendees?search=sam: paid orders with their tickets
router.get('/:id/attendees', validateId, async (req, res) => {
  const { search } = parseInput(attendeesQuerySchema, req.query);
  const ownsEvent = await Event.exists({ _id: req.params.id, organizer: req.user._id });
  if (!ownsEvent) {
    throw new HttpError(404, 'Event not found');
  }
  res.json(await listAttendees(req.params.id, search));
});

// PATCH /api/organizer/events/:id: edit details (capacity rules live in eventService)
router.patch('/:id', validateId, validate(updateEventSchema), async (req, res) => {
  const event = await updateEvent(req.params.id, req.user._id, req.body);
  res.json({ event });
});

// PATCH /api/organizer/events/:id/status: publish or unpublish
router.patch('/:id/status', validateId, validate(statusSchema), async (req, res) => {
  const event = await Event.findOneAndUpdate(
    { _id: req.params.id, organizer: req.user._id },
    { $set: { status: req.body.status } },
    { returnDocument: 'after' },
  );
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }
  res.json({ event });
});

export default router;
