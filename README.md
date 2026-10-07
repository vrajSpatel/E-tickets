# Event Ticketing with QR Check-in

Organizers sell tickets for their events, buyers get signed QR-code tickets on screen and by email, and the door staff check people in by scanning them with a phone.

## Screenshots

<!-- TODO: capture these four screens at phone width and replace each line with an image, e.g.
     ![Upcoming events](docs/screenshots/events.png) -->

- TODO: Upcoming events (home page)
- TODO: Order confirmation with the QR-code tickets
- TODO: Door check-in showing "Valid — checked in"
- TODO: Organizer dashboard (sold, checked in, revenue, attendees)

## Features

**For buyers** (no account needed)

- Browse upcoming events and buy 1 to 5 tickets with a name and an email address
- Get the tickets as QR codes on the confirmation page and by email
- The confirmation link contains a random secret, so nobody can guess someone else's tickets

**For organizers**

- Create, edit, publish and unpublish events. Drafts stay hidden from the public
- A dashboard per event: tickets sold, checked in, revenue and orders, plus a searchable attendee list. It refreshes every 10 seconds
- Check people in at the door with the phone camera, or by typing the code: green "Valid — checked in", amber "Already used at 10:02", red "Invalid ticket"
- A demo account with sample events, one click away on the login page

**Under the hood**

- **No overselling:** tickets are reserved with a single atomic MongoDB update, so 20 people buying the last 3 tickets at the same moment means exactly 3 succeed
- **Single-use tickets:** check-in is also one atomic update. Two scanners scanning the same ticket at once get one "valid" and one "already used"
- **Signed QR codes:** each code is the ticket id plus an HMAC-SHA256 signature, checked with a constant-time comparison before any database lookup
- **Idempotent order fulfilment:** safe to run twice, ready for payment webhooks that arrive more than once
- **Security basics:** bcrypt password hashing, JWT in an httpOnly cookie, Zod validation on every input, helmet security headers with a Content Security Policy, and rate limits on login, sign-up and purchase
- **Payments are mocked.** The real Stripe Checkout integration is planned step by step in [incomplete.md](incomplete.md)

## Tech stack

- **Client:** React (Vite), React Router, Tailwind CSS
- **Server:** Node.js, Express, MongoDB with Mongoose
- **Auth:** bcrypt password hashing, JWT in an httpOnly cookie
- **Validation:** Zod
- **Security:** helmet (security headers, Content Security Policy), express-rate-limit
- **QR codes:** `qrcode` to generate them, `@yudiel/react-qr-scanner` to scan them with the camera
- **Email:** Nodemailer, with a free [Ethereal](https://ethereal.email) test inbox in development

## Quick start

Requirements: Node.js 22.9 or newer, and MongoDB running locally (or a MongoDB Atlas connection string in `MONGODB_URI`).

```bash
npm install
cp server/.env.example server/.env
npm run seed
npm run dev
```

On Windows Command Prompt, use `copy server\.env.example server\.env` for the second command.

Open http://localhost:5173, go to **Organizer login** and click **Use demo account**. `npm run seed` creates the demo organizer with five sample events, orders and check-ins. Run it again at any time to reset the demo data (other accounts are left alone).

### A 3-minute demo

1. Log in with the demo account. **My events** lists the sample events.
2. Create an event with **New event**. New events are drafts: back on **My events**, click **Publish**.
3. Open the event's **Dashboard**, click **Public page**, and buy two tickets with your name and any email address.
4. The confirmation page shows the QR codes. The email is "sent" to an Ethereal test inbox: open the **Preview** link printed in the server log.
5. On the event's dashboard, click **Check-in** and scan a QR code with the webcam (or type the code under it). Scan it again to see "Already used".
6. Back on the dashboard, the checked-in count goes up within 10 seconds.

### Running the production build

In production, Express serves the built React app and the API on one address.

1. In `server/.env`, set `NODE_ENV=production`, and replace both secrets with random values (the server refuses the placeholders in production).
2. Build and start:

   ```bash
   npm run build
   npm start
   ```

3. Open http://localhost:4000.

The login cookie is HTTPS-only in production. Chrome and Firefox make an exception for `localhost`, Safari doesn't.

## Trying the scanner on a phone

Browsers only give a web page access to the camera on a **secure context**: a page served over **HTTPS**, or from **localhost**. Opening the dev server from a phone at `http://192.168.x.x:5173` is neither, so the camera is blocked (manual code entry still works). Ways to test the camera:

1. **Laptop webcam (easiest):** open the check-in page at `http://localhost:5173` on the laptop, and hold a ticket's QR code up to the webcam, for example on your phone from the confirmation page or the email preview link.
2. **Android phone over USB:** enable USB debugging on the phone, connect it, open `chrome://inspect/#devices` in desktop Chrome, and add **port forwarding** for `5173` → `localhost:5173`. On the phone, open `http://localhost:5173`: it's localhost, so the camera is allowed.
3. **Any phone through an HTTPS tunnel:** with [Cloudflare's `cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) installed, run `cloudflared tunnel --url http://localhost:5173` and open the `https://….trycloudflare.com` address it prints on the phone. (`client/vite.config.js` already allows `.trycloudflare.com` hosts.)

In production the app is served over HTTPS, so phones work directly.

## Environment variables

Set in `server/.env` (see [`server/.env.example`](server/.env.example)). They're validated when the server starts: if one is missing or invalid, the server prints what's wrong and exits.

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | Port the API listens on | `4000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/event-ticketing` |
| `NODE_ENV` | `development`, `production` or `test` | `development` |
| `JWT_SECRET` | Signs login tokens. At least 32 characters. The placeholder from `.env.example` works locally, but is refused when `NODE_ENV=production` | required |
| `QR_SECRET` | Signs ticket QR codes (HMAC-SHA256). Same rules as `JWT_SECRET`, with a different value. Changing it invalidates issued tickets | required |
| `APP_URL` | Public address of the site, used for links in emails | `http://localhost:5173` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Outgoing email server. Leave `SMTP_HOST` empty in development to use an [Ethereal](https://ethereal.email) test inbox (preview links are printed in the server log) | Ethereal |
| `EMAIL_FROM` | Sender shown on ticket emails | `Event Ticketing <tickets@example.com>` |
| `DEMO_MODE` | `true` shows a **Use demo account** button on the login page (run `npm run seed` first) | `false` (`true` in `.env.example`) |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["React app<br/>React Router, Tailwind"]
    Scanner["Check-in page<br/>camera QR scanner"]
  end

  subgraph Server["Express API (Node.js)"]
    MW["helmet, rate limits,<br/>Zod validation, auth"]
    Routes["Routes"]
    Services["Services<br/>orders, tickets, payment mock, email"]
  end

  DB[("MongoDB")]
  Mail["SMTP server<br/>(Ethereal in development)"]
  CDN["jsDelivr<br/>QR decoder, only when the browser<br/>has no built-in BarcodeDetector"]

  UI -->|"/api requests, JSON + httpOnly cookie"| MW
  Scanner -->|"POST /api/organizer/checkin"| MW
  MW --> Routes --> Services
  Services -->|"atomic updates"| DB
  Services -->|"ticket emails with QR codes"| Mail
  Scanner -.-> CDN
```

- **One origin.** In development, the Vite dev server forwards `/api` to Express. In production, Express serves the built React app itself. Either way the browser sees one address, so there's no CORS setup and the login cookie just works.
- **Buying:** reserve tickets atomically (`ticketsAvailable >= quantity`, then `$inc`) → create a pending order → mock payment → `fulfillOrder` turns it `paid` exactly once and creates the tickets → the email is sent in the background.
- **Checking in:** verify the QR code's signature (no database needed) → one atomic update that only matches a ticket that's still `valid`.

## Project structure

```
client/          React app (Vite + Tailwind)
  src/pages/     one component per screen (organizer/ for the organizer side)
  src/components/ reusable UI pieces
server/
  src/
    models/      Mongoose models: User, Event, Order, Ticket
    routes/      Express routers, one file per resource
    middleware/  auth, validation, rate limits and error handling
    services/    business logic (orders, tickets, payment mock, email, dashboard)
    scripts/     seed script (npm run seed)
incomplete.md    what's not finished, including the payment integration plan
```

## Why I built this

TODO (write yourself)

## Key decisions and trade-offs

TODO (write yourself)

## What I'd improve next

TODO (write yourself)

## Roadmap

See [incomplete.md](incomplete.md). The payment step is currently a mock, and that file describes the Stripe Checkout integration step by step, along with the other known gaps.
