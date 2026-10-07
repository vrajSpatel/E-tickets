import { Router } from 'express';
import { z } from 'zod';
import { Order } from '../models/Order.js';
import { validate, validateId } from '../middleware/validate.js';
import { purchaseLimiter } from '../middleware/rateLimit.js';
import { purchaseTickets } from '../services/orderService.js';
import { getTicketsWithQrCodes } from '../services/ticketService.js';
import { HttpError } from '../utils/httpError.js';
import { emailSchema, objectIdSchema } from '../utils/schemas.js';

// Public routes for buyers (no account needed).
const router = Router();

const createOrderSchema = z.object({
  eventId: objectIdSchema,
  buyerName: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
  buyerEmail: emailSchema,
  quantity: z
    .number('Choose how many tickets')
    .int('Choose how many tickets')
    .min(1, 'Choose at least 1 ticket')
    .max(5, 'You can buy up to 5 tickets per order'),
});

// ?token=... from the confirmation link
const orderQuerySchema = z.object({
  token: z.string().min(1).max(100),
});

// POST /api/orders: buy tickets
router.post('/', purchaseLimiter, validate(createOrderSchema), async (req, res) => {
  const order = await purchaseTickets(req.body);
  // The access token is only ever sent here (and in the confirmation link).
  res.status(201).json({ orderId: order._id, accessToken: order.accessToken });
});

// GET /api/orders/:id?token=...: the confirmation page, with QR codes.
// Needs the order's secret token: without it, anyone could look up tickets by id.
router.get('/:id', validateId, async (req, res) => {
  // A missing or malformed token is treated like a wrong one, so a broken link
  // shows "Order not found" rather than a form error.
  const query = orderQuerySchema.safeParse(req.query);
  if (!query.success) {
    throw new HttpError(404, 'Order not found');
  }

  const order = await Order.findOne({ _id: req.params.id, accessToken: query.data.token }).populate(
    'event',
    'title venue startsAt',
  );
  if (!order) {
    throw new HttpError(404, 'Order not found');
  }

  const tickets = await getTicketsWithQrCodes(order._id);
  res.json({ order, tickets });
});

export default router;
