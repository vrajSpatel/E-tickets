# Event Ticketing with QR Check-in

Organizers sell tickets for their events, buyers get signed QR-code tickets, and the door staff check people in by scanning them with a phone.

> Work in progress. This README is completed in the final build steps.

## Screenshots

TODO

## Features

TODO

## Tech stack

- **Client:** React (Vite), React Router, Tailwind CSS
- **Server:** Node.js, Express, MongoDB with Mongoose
- **Auth:** bcrypt password hashing, JWT in an httpOnly cookie
- **Validation:** Zod
- **Security:** helmet (security headers, Content Security Policy), express-rate-limit

## Quick start

Requirements: Node.js 22.9 or newer, and MongoDB running locally (or a MongoDB Atlas connection string).

```bash
npm install
cp server/.env.example server/.env
npm run dev
```

On Windows Command Prompt, use `copy server\.env.example server\.env` for the second command.

Open http://localhost:5173. The API runs on http://localhost:4000, and the Vite dev server forwards every `/api` request to it.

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

## Project structure

```
client/          React app (Vite + Tailwind)
server/
  src/
    models/      Mongoose models
    routes/      Express routers, one file per resource
    middleware/  auth, validation and error handling
    services/    business logic (orders, tickets, payment mock, email)
    scripts/     seed script
```

## Architecture

TODO

## Roadmap

See [incomplete.md](incomplete.md). The payment step is currently a mock, and that file describes the Stripe Checkout integration step by step.
