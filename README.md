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

## Quick start

Requirements: Node.js 22.9 or newer, and MongoDB running locally (or a MongoDB Atlas connection string).

```bash
npm install
cp server/.env.example server/.env
npm run dev
```

On Windows Command Prompt, use `copy server\.env.example server\.env` for the second command.

Open http://localhost:5173. The API runs on http://localhost:4000, and the Vite dev server forwards every `/api` request to it.

## Environment variables

Set in `server/.env` (see [`server/.env.example`](server/.env.example)).

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | Port the API listens on | `4000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/event-ticketing` |
| `NODE_ENV` | `development` or `production` | `development` |
| `JWT_SECRET` | Signs login tokens. Use a long random value in production | required |
| `QR_SECRET` | Signs ticket QR codes (HMAC-SHA256). Changing it invalidates issued tickets | required |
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
