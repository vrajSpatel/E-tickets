// Fills the database with demo data: the demo organizer and five upcoming events,
// with orders, tickets and check-ins, so every screen has something to show.
//   npm run seed   (from the project root)
// Safe to run again: it first deletes the previous demo organizer and everything
// attached to their events. Other accounts are never touched.
import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { config } from '../config.js';
import { connectToDatabase } from '../db.js';
import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { Order } from '../models/Order.js';
import { Ticket } from '../models/Ticket.js';
import { DEMO_ACCOUNT } from '../utils/demoAccount.js';

const BCRYPT_ROUNDS = 12; // the same cost as routes/auth.js
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

// A local date and time `days` from today, like daysFromNow(9, 19) for 7 PM in 9 days.
function daysFromNow(days, hours, minutes = 0) {
  const date = new Date(Date.now() + days * DAY);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

// About an hour from now, rounded up to the next quarter hour: doors are already open.
function startingSoon() {
  const quarterHour = 15 * MINUTE;
  return new Date(Math.ceil((Date.now() + 60 * MINUTE) / quarterHour) * quarterHour);
}

// `sold` tickets go to buyers; the first `checkedIn` of them have been scanned at the door.
const EVENTS = [
  {
    title: 'Late Night Jazz at The Blue Room',
    venue: 'The Blue Room, 214 Harbor Street',
    startsAt: startingSoon(),
    description:
      'The Marlowe Trio plays two sets of standards and originals in our candle-lit basement.\n\n' +
      'Doors are open: grab a drink before the first set. Seating is first come, first served.',
    capacity: 80,
    priceCents: 2500,
    status: 'published',
    sold: 72,
    checkedIn: 30,
  },
  {
    title: 'Riverside Indie Showcase',
    venue: 'Riverside Hall, 48 Mill Road',
    startsAt: daysFromNow(9, 19),
    description:
      'Four local bands, one stage: Paper Lanterns, The Low Tides, Sunday Static and Kite Season.\n\n' +
      'All ages. Food trucks outside from 6 PM.',
    capacity: 200,
    priceCents: 1800,
    status: 'published',
    sold: 64,
    checkedIn: 0,
  },
  {
    title: 'Beginner Pottery Workshop',
    venue: 'Clay Corner Studio, 12 Elm Street',
    startsAt: daysFromNow(16, 10),
    description:
      'Learn to center clay and throw your first bowl on the wheel in this three-hour, hands-on class.\n\n' +
      'All materials and firing included. Wear clothes that can get muddy.',
    capacity: 12,
    priceCents: 4500,
    status: 'published',
    sold: 12,
    checkedIn: 0,
  },
  {
    title: 'Community 5K Fun Run',
    venue: 'Lakeside Park, north entrance',
    startsAt: daysFromNow(23, 8),
    description:
      'A relaxed 5K loop around the lake for runners, walkers and strollers. Every finisher gets a medal.\n\n' +
      'Free to enter, but please register so we can plan the water stations.',
    capacity: 300,
    priceCents: 0,
    status: 'published',
    sold: 87,
    checkedIn: 0,
  },
  {
    title: 'Startup Pitch Night',
    venue: 'The Foundry Coworking, 3rd floor',
    startsAt: daysFromNow(30, 18, 30),
    description: 'Eight early-stage founders pitch to a panel of local investors. Networking and pizza afterwards.',
    capacity: 120,
    priceCents: 1000,
    status: 'draft',
    sold: 0,
    checkedIn: 0,
  },
];

// 16 first names x 12 last names, combined so the first 48 buyers all have different names.
const FIRST_NAMES = ['Ava', 'Liam', 'Sofia', 'Noah', 'Maya', 'Ethan', 'Priya', 'Lucas',
  'Chloe', 'Mateo', 'Hana', 'Omar', 'Grace', 'Diego', 'Zoe', 'Kai'];
const LAST_NAMES = ['Patel', 'Nguyen', 'Garcia', 'Kim', 'Okafor', 'Rossi', 'Chen', 'Silva',
  'Murphy', 'Haddad', 'Larsen', 'Novak'];
// Tickets per order, used in turn
const QUANTITIES = [2, 1, 3, 2, 4, 1, 2, 2, 1, 3];

let buyerCount = 0;
function nextBuyer() {
  const first = FIRST_NAMES[buyerCount % FIRST_NAMES.length];
  const last = LAST_NAMES[(buyerCount * 5) % LAST_NAMES.length];
  buyerCount++;
  return { name: `${first} ${last}`, email: `${first}.${last}@example.com`.toLowerCase() };
}

// Delete the old demo organizer, their events, and those events' orders and tickets.
async function removePreviousDemoData() {
  const organizer = await User.findOne({ email: DEMO_ACCOUNT.email });
  if (!organizer) return;

  const eventIds = await Event.find({ organizer: organizer._id }).distinct('_id');
  await Ticket.deleteMany({ event: { $in: eventIds } });
  await Order.deleteMany({ event: { $in: eventIds } });
  await Event.deleteMany({ _id: { $in: eventIds } });
  await organizer.deleteOne();
}

async function seedEvent(organizer, { sold, checkedIn, ...details }) {
  const event = await Event.create({
    ...details,
    organizer: organizer._id,
    ticketsAvailable: details.capacity - sold,
  });

  // Paid orders of 1 to 4 tickets, until `sold` tickets are taken
  const orderData = [];
  let remaining = sold;
  while (remaining > 0) {
    const quantity = Math.min(QUANTITIES[orderData.length % QUANTITIES.length], remaining);
    const buyer = nextBuyer();
    orderData.push({
      event: event._id,
      buyerName: buyer.name,
      buyerEmail: buyer.email,
      quantity,
      amountCents: quantity * event.priceCents,
      status: 'paid',
      accessToken: crypto.randomBytes(24).toString('base64url'),
    });
    remaining -= quantity;
  }
  const orders = await Order.insertMany(orderData);

  // One ticket per seat. The first `checkedIn` were scanned over the last 40 minutes.
  const ticketData = [];
  for (const order of orders) {
    for (let number = 1; number <= order.quantity; number++) {
      const isCheckedIn = ticketData.length < checkedIn;
      ticketData.push({
        order: order._id,
        event: event._id,
        number,
        holderName: order.buyerName,
        status: isCheckedIn ? 'used' : 'valid',
        checkedInAt: isCheckedIn ? new Date(Date.now() - (checkedIn - ticketData.length) * 80 * 1000) : null,
      });
    }
  }
  await Ticket.insertMany(ticketData);

  return { event, orders, checkedIn };
}

await connectToDatabase(config.mongoUri);

try {
  // Wait until every index exists (like the unique email), in case this is a fresh database.
  await Promise.all([User.init(), Event.init(), Order.init(), Ticket.init()]);
  await removePreviousDemoData();

  const organizer = await User.create({
    name: DEMO_ACCOUNT.name,
    email: DEMO_ACCOUNT.email,
    passwordHash: await bcrypt.hash(DEMO_ACCOUNT.password, BCRYPT_ROUNDS),
  });

  const results = [];
  for (const details of EVENTS) {
    results.push(await seedEvent(organizer, details));
  }

  console.log('\nDemo data ready.');
  console.log(`  Log in as ${DEMO_ACCOUNT.email} / ${DEMO_ACCOUNT.password}`);
  console.log('  (or click "Use demo account" on the login page when DEMO_MODE=true)\n');
  for (const { event, orders, checkedIn } of results) {
    const status = event.status === 'draft' ? 'draft' : `${event.ticketsSold}/${event.capacity} sold`;
    console.log(`  ${event.title}: ${status}, ${orders.length} orders, ${checkedIn} checked in`);
  }

  // The last order of tonight's event has tickets that haven't been scanned yet
  const tonight = results[0];
  const order = tonight.orders.at(-1);
  console.log('\n  Tickets to try the door scanner with (not checked in yet):');
  console.log(`  ${config.appUrl}/orders/${order._id}?token=${order.accessToken}\n`);
} finally {
  await mongoose.disconnect();
}
