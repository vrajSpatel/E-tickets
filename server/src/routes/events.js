import { Router } from 'express';
import { Event } from '../models/Event.js';
import { validateId } from '../middleware/validate.js';
import { HttpError } from '../utils/httpError.js';

// Public routes: anyone can browse published events, no login needed.
const router = Router();

// GET /api/events: upcoming published events, soonest first
router.get('/', async (req, res) => {
  const events = await Event.find({ status: 'published', startsAt: { $gte: new Date() } })
    .sort({ startsAt: 1 })
    .limit(50)
    .populate('organizer', 'name');

  res.json({ events });
});

// GET /api/events/:id: one published event (drafts are invisible to the public)
router.get('/:id', validateId, async (req, res) => {
  const event = await Event.findOne({ _id: req.params.id, status: 'published' }).populate(
    'organizer',
    'name',
  );
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }

  res.json({ event });
});

export default router;
