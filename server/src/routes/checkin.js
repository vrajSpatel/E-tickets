import { Router } from 'express';
import { z } from 'zod';
import { Event } from '../models/Event.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { checkInTicket } from '../services/ticketService.js';
import { HttpError } from '../utils/httpError.js';
import { objectIdSchema } from '../utils/schemas.js';

// Door check-in, for organizers only.
const router = Router();
router.use(requireAuth);

const checkInSchema = z.object({
  eventId: objectIdSchema,
  code: z.string().trim().min(1, 'Scan or type a ticket code').max(200, 'That code is too long'),
});

// POST /api/organizer/checkin  { eventId, code }
// Always answers 200 with { result: 'valid' | 'used' | 'invalid' } for a scanned code:
// an invalid ticket is a normal answer at the door, not a failed request.
router.post('/', validate(checkInSchema), async (req, res) => {
  const { eventId, code } = req.body;

  // Organizers can only check people in at their own events.
  const ownsEvent = await Event.exists({ _id: eventId, organizer: req.user._id });
  if (!ownsEvent) {
    throw new HttpError(404, 'Event not found');
  }

  const { result, ticket } = await checkInTicket(code, eventId);
  res.json({
    result,
    ticket: ticket && {
      holderName: ticket.holderName,
      number: ticket.number,
      checkedInAt: ticket.checkedInAt,
    },
  });
});

export default router;
