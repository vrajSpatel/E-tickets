# Event Ticketing with QR Check-in

Organizers sell tickets for their events, buyers get signed QR-code tickets on screen and by email, and the door staff check people in by scanning them with a phone.

Then I ran it on Kubernetes and broke it on purpose, to prove that it repairs itself and never sells the same seat twice. That part is called **[Chaos Day](#chaos-day)**.

**To run it, see [HOW_TO_RUN.md](HOW_TO_RUN.md).** Everything is free and runs on one laptop.

## In plain words

**The app.** Someone organizing a concert creates an event and says how many seats there are. People buy tickets on the website and get a QR code. At the door, staff scan the code with a phone, which shows green for a valid ticket and amber if it was already used.

**The hard part.** Imagine 5 seats left and 20 people pressing "Buy" in the same second. A careless website sells 20 tickets. This one sells exactly 5 and tells the other 15 it's sold out.

**Why break it?** Real websites fail: servers crash, databases restart, someone releases a bad update, or a popular show brings a sudden crowd. It's better to find out what happens on a quiet afternoon than on the night of the show. So I kept several copies of the app running, sent simulated buyers at it, and then:

- shut down copies of the app at random, again and again
- shut down the database in the middle of a sale
- emptied a whole server
- released a version that doesn't work
- sent a sudden crowd

Each time I measured how many purchases still worked, how long recovery took, and whether a single ticket too many was sold. It never was. But the first database test did find a real bug: two orders were marked as paid and got no tickets. That is fixed now, and it's the kind of problem this exercise exists to find.

## Screenshots

| Upcoming events | Tickets with QR codes |
| --- | --- |
| ![Upcoming events](docs/screenshots/events.png) | ![Order confirmation with QR codes](docs/screenshots/tickets.png) |

| Organizer dashboard | Grafana during the pod-killing experiment |
| --- | --- |
| ![Organizer dashboard](docs/screenshots/dashboard.png) | ![Grafana dashboard](docs/screenshots/grafana.png) |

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
- **Tests and CI:** Jest, Supertest, GitHub Actions
- **Running it:** Docker, Kubernetes (kind), Helm, Argo CD, Prometheus, Grafana, k6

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
| `EMAIL_ENABLED` | `false` stops ticket emails, for tests and load tests | `true` |
| `PURCHASE_LIMIT` | Orders allowed per IP address every 15 minutes | `20` |
| `LOG_LEVEL` | `debug`, `info`, `warn`, `error` or `silent` | `info` |
| `SHUTDOWN_DELAY_MS` | How long to keep serving after being told to stop, so Kubernetes can redirect traffic first | `0` |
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
- **Buying:** reserve tickets atomically (`ticketsAvailable >= quantity`, then `$inc`) → create a pending order → mock payment → `fulfillOrder` creates the tickets and turns the order `paid` exactly once → the email is sent in the background.
- **Checking in:** verify the QR code's signature (no database needed) → one atomic update that only matches a ticket that's still `valid`.

## Chaos Day

The app on a three-node Kubernetes cluster on a laptop, deployed from git, monitored, load-tested and broken on purpose.

```mermaid
flowchart LR
  Dev["git push"] --> CI["GitHub Actions<br/>test, build images,<br/>update the tag in gitops/"]
  CI --> GHCR[("Container registry")]
  CI --> Repo["gitops/ in this repo"]
  Repo -->|"checked every 30 s"| Argo["Argo CD"]
  GHCR -->|"images"| API

  subgraph kind["kind cluster: 1 control plane, 2 workers"]
    Argo -->|"applies the Helm chart"| Web
    Web["web x2<br/>nginx + React"] --> API["api x3 to x8<br/>Express"]
    API --> DB[("MongoDB<br/>StatefulSet")]
    HPA["Autoscaler"] -.->|"adds pods when busy"| API
    Prom["Prometheus"] -->|"reads /metrics"| API
    Prom --> Graf["Grafana"]
    Prom --> Alert["Alertmanager"]
  end

  K6["k6 buyers"] --> Web
  Chaos["chaos/ scripts"] -.->|"break things"| kind
```

### Results

| What I broke | Purchases | Succeeded | 95% faster than | Recovery | Oversold |
| --- | --- | --- | --- | --- | --- |
| Killed an API pod every 30 s for 10 min (19 pods) | 17,985 | 100% | 145 ms | 4.3 s on average | 0 |
| Deleted the database pod | 2,676 | 100% | 2,175 ms | 7.9 s | 0 |
| Emptied a node | 2,700 | 100% | 44 ms | 8.2 s | 0 |
| Released a broken version | 4,501 | 100% | 31 ms | 33.7 s with `git revert` | 0 |
| Six times the traffic | 11,811 | 100% | 291 ms | 3 to 8 pods in 35 s | 0 |

These are the results after the fixes. The first database run lost four tickets that buyers had paid for, and the latency target is still missed while the database restarts.

Every number, with its date and the command that produced it, is in [METRICS.md](METRICS.md). What I expected, what happened and what I changed is in the [game-day report](docs/chaos-report.md).

### Targets

- 99.5% of purchase requests succeed ("sold out" is a correct answer, not a failure)
- 95% of purchases take less than 300 ms, over 30 minutes

Prometheus checks both and raises an alert when they're at risk, when pods keep restarting, or when fewer than two API pods are ready.

### What changed in the app to make this work

- **Health checks:** `/healthz` (is the process alive?) and `/readyz` (should it get traffic?)
- **Graceful shutdown:** when told to stop, the server finishes the purchases in progress before it exits
- **Database retries:** it waits for a missing database, a bit longer each time, instead of crashing
- **Metrics and logs:** `/metrics` for Prometheus, and JSON logs where every request has an id
- **Order of writes:** tickets are created before an order is marked paid, so a crash can't leave a paid order empty

### Words used here

| Word | Meaning |
| --- | --- |
| Pod | One running copy of a program. Kubernetes replaces it when it dies |
| Deployment | "Keep this many copies of this pod running", including how to swap in a new version |
| Service | One fixed address in front of pods that come and go. It only sends traffic to ready ones |
| Probe | A question Kubernetes keeps asking a pod: are you alive, and are you ready? |
| Helm chart | The app's Kubernetes files as one package, with settings you can change |
| GitOps | Git holds the desired state, and Argo CD makes the cluster match it. Undoing a release is a `git revert` |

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
  tests/         Jest tests
helm/e-tickets/  Kubernetes files for the app, plus alerts and the Grafana dashboard
gitops/          what should be running: Argo CD watches this folder
cluster/         settings for kind, the monitoring stack and Argo CD
chaos/           the five experiments and the k6 load test
docs/            game-day report and screenshots
incomplete.md    what's not finished, including the payment integration plan
```

## Why I built this

Selling tickets looks simple until many people want the last one at the same time, so the app started as a way to get that right. Chaos Day came next: it's easy to say an app is reliable, and more useful to break it and measure what happens.

## Key decisions and trade-offs

- **One atomic update instead of a lock or a queue** to reserve seats. It is simple and it held up in every experiment. All purchases for one event do update the same database record, which would become the bottleneck for a very large sale.
- **Tickets first, then "paid", instead of a transaction.** Transactions need a MongoDB replica set, and the app should also run on a plain local MongoDB.
- **One database pod.** Purchases wait while it restarts. A real deployment would run three members, so another could take over in seconds.
- **The API stays "ready" for 30 seconds without a database.** Otherwise all copies would drop out at once and a short restart would become a full outage.
- **My own MongoDB StatefulSet** instead of Bitnami's chart, whose free images are no longer maintained.
- **Secrets are generated on the cluster** and never committed. A team would use Sealed Secrets or SOPS to keep encrypted ones in git.

## What I'd improve next

- Three MongoDB members, and repeat the database experiment
- A cleanup job for orders that were cut off half way
- Real payments (Stripe test mode is planned in [incomplete.md](incomplete.md))
- Send alerts somewhere, such as email or Slack. Today they only show in Alertmanager

## Roadmap

See [incomplete.md](incomplete.md). The payment step is currently a mock, and that file describes the Stripe Checkout integration step by step, along with the other known gaps.
