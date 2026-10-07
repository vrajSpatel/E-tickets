# What's not finished

Known gaps and planned improvements. Kept up to date as the project is built.

## Payment gateway (to do)

Right now, [server/src/services/paymentService.js](server/src/services/paymentService.js) is a **mock**: `confirmPayment(order)` always succeeds, and the purchase completes immediately. The UI says "Payment integration coming soon." The rest of the order flow was built so a real gateway slots in without changing the core rules:

- tickets are reserved atomically **before** payment (no overselling while the buyer pays)
- orders start as `pending`
- `fulfillOrder(orderId)` in [server/src/services/orderService.js](server/src/services/orderService.js) is **idempotent**: the atomic `pending → paid` update can only win once, so a webhook delivered twice can't create duplicate tickets

### The plan: Stripe Checkout in test mode

```
Buyer          Our client            Our server                         Stripe
  | Confirm order |                      |                                  |
  |-------------->| POST /api/orders --->| reserve tickets (atomic $inc)    |
  |               |                      | create order (pending)           |
  |               |                      | create Checkout Session -------->|
  |               |                      |   metadata: { orderId }          |
  |               |<---- { checkoutUrl } |<------------- session.url -------|
  |<-- redirect to Stripe's hosted payment page --------------------------->|
  |  pays with a test card                                                  |
  |<-- redirect to success_url (/orders/:id?token=...) ---------------------|
  |  page shows "Processing…" and polls GET /api/orders/:id                 |
  |                                      |<-- POST /api/webhooks/stripe ----|
  |                                      |    checkout.session.completed    |
  |                                      | verify signature                 |
  |                                      | fulfillOrder(orderId) → tickets  |
  |                                      | send ticket email                |
  |  next poll: status "paid" → QR codes |                                  |
```

### Steps

1. **Install the SDK** (ask before adding it): `npm install stripe -w server`.
2. **Environment variables** (add to [server/.env.example](server/.env.example) and [server/src/config.js](server/src/config.js)):
   - `STRIPE_SECRET_KEY`: the test secret key `sk_test_...` from the Stripe dashboard (Developers → API keys)
   - `STRIPE_WEBHOOK_SECRET`: the signing secret `whsec_...`. Locally, the Stripe CLI prints it. In production, it's shown when you add the webhook endpoint in the dashboard
   - `APP_URL`: the site's public URL (`http://localhost:5173` in development), used to build the success and cancel URLs
3. **Replace the mock** in [server/src/services/paymentService.js](server/src/services/paymentService.js) with `createCheckoutSession(order, event)`:
   - `stripe.checkout.sessions.create({ mode: 'payment', line_items: [{ price_data: { currency: 'usd', unit_amount: event.priceCents, product_data: { name: event.title } }, quantity: order.quantity }], customer_email: order.buyerEmail, metadata: { orderId: String(order._id) }, success_url, cancel_url, expires_at })`
   - `unit_amount` is already in cents, because we store integer cents
   - `success_url`: `${APP_URL}/orders/${order._id}?token=${order.accessToken}`. `cancel_url`: the event page
   - `expires_at`: 30 minutes from now (Stripe's minimum), so abandoned checkouts give their tickets back quickly
4. **Change the purchase flow** in [server/src/services/orderService.js](server/src/services/orderService.js): `purchaseTickets` keeps the atomic reservation and the pending order, then creates the Checkout Session and returns `session.url` **instead of** calling `confirmPayment` and `fulfillOrder`. If creating the session fails, release the reservation (the existing `releaseReservation` already does this).
5. **Add the webhook route**, new file `server/src/routes/webhooks.js`, mounted in [server/src/app.js](server/src/app.js) **before** `app.use(express.json())`:
   - `app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), handler)`. Stripe signs the **raw bytes** of the body, and once `express.json()` has parsed the body, those exact bytes are gone and the signature can't be checked.
   - Verify with `stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], STRIPE_WEBHOOK_SECRET)`. If it throws, respond `400` and do nothing else.
   - `checkout.session.completed` (with `payment_status === 'paid'`): call `fulfillOrder(session.metadata.orderId)`. If it reports `created: true`, send the ticket email. It's idempotent, so redeliveries are harmless.
   - `checkout.session.expired`: cancel the order **atomically, only if still pending** (`findOneAndUpdate({ _id, status: 'pending' }, { $set: { status: 'cancelled' } })`). Only if that matched, give the tickets back with `$inc: { ticketsAvailable: +quantity }`. That guarantees tickets are returned exactly once, and never for a paid order.
   - Respond `200` quickly. Stripe retries failed deliveries, and may deliver an event more than once or out of order.
   - (Optional) `checkout.session.async_payment_succeeded` / `_failed`, for payment methods that confirm later.
6. **Client**: in [client/src/components/BuyForm.jsx](client/src/components/BuyForm.jsx), redirect to the returned URL with `window.location.href = checkoutUrl` instead of navigating to the order page. Remove the "Payment integration coming soon." note.
7. **Success page**: in [client/src/pages/OrderPage.jsx](client/src/pages/OrderPage.jsx), the webhook may arrive **after** the buyer is redirected back. While `order.status === 'pending'`, show "Processing your payment…" and re-fetch every 2 seconds (stop after about a minute and show "This is taking longer than expected. We'll email your tickets"). Show the QR codes once it's `paid`.

### Testing locally

1. Install the Stripe CLI, then run `stripe login`.
2. Forward webhooks to the local server: `stripe listen --forward-to localhost:4000/api/webhooks/stripe`. Copy the `whsec_...` it prints into `STRIPE_WEBHOOK_SECRET`.
3. Buy tickets in the app and pay on Stripe's page with a test card: `4242 4242 4242 4242`, any future expiry date, any CVC, any postal code. Declined card: `4000 0000 0000 0002`.
4. Watch the `stripe listen` terminal: you should see `checkout.session.completed` delivered with a `200`.
5. To test expiry without waiting: `stripe checkout sessions expire <session id>` (or use the dashboard) and confirm the tickets come back.

### Tests to add

- A webhook request with an invalid or missing `stripe-signature` is rejected with 400 and changes nothing.
- The same `checkout.session.completed` event delivered twice creates the tickets only once.
- An expired session cancels a pending order and returns its tickets exactly once, and does nothing to a paid order.

## Proof tests and CI (Step 10, skipped)

The two concurrency guarantees and the signature check were each verified by hand during the build: 20 simultaneous purchases with 3 tickets left gave exactly 3 orders; scanning a ticket twice gave "valid", then "already used"; 5 simultaneous scans of one ticket gave 1 "valid" and 4 "already used"; tampered codes were rejected. Nothing checks them automatically yet, so a future change could break them silently.

### The tests to write

With Jest, Supertest and mongodb-memory-server (all listed in the spec, as dev dependencies of `server`):

1. **No overselling:** create a published event with 5 tickets left, send 20 `POST /api/orders` requests at once with `Promise.all`, and expect exactly 5 answers of `201` and 15 of `409`, `ticketsAvailable` at 0, and 5 tickets in the database.
2. **Single use:** buy one ticket, log in as the organizer, `POST /api/organizer/checkin` with its code twice: `result: 'valid'`, then `result: 'used'`.
3. **Tampered QR code:** change one character of the signature (and, separately, swap in another ticket's id): `result: 'invalid'`, and no ticket changes status.

### Things to handle

- **Supertest needs the app without a port:** [server/src/app.js](server/src/app.js) already exports `createApp()` for exactly this. Connect Mongoose to `MongoMemoryServer.create()`'s `getUri()` in `beforeAll`, and stop both in `afterAll`.
- **Config is validated on import:** set `NODE_ENV=test` and two 32+ character secrets before anything imports `config.js` (a Jest `setupFiles` script, or the `env` of the npm script).
- **Rate limits:** the purchase limit is 20 per 15 minutes per IP, and every Supertest request comes from the same IP. Skip the limiters when `NODE_ENV=test` (express-rate-limit's `skip` option), or the 20-request test sits exactly at the limit and later tests get 429s.
- **Emails:** a purchase sends the ticket email in the background, which would try to reach Ethereal over the network. Skip sending when `NODE_ENV=test`, or mock `emailService.js`.
- **ES modules:** the server uses `import`/`export`. Jest runs ES modules with `NODE_OPTIONS=--experimental-vm-modules`, for example `"test": "node --experimental-vm-modules ../node_modules/jest/bin/jest.js"` in `server/package.json`.

### CI with GitHub Actions

A workflow in `.github/workflows/test.yml` that runs on every push: check out the code, set up Node 22 with npm caching, `npm ci`, then `npm test -w server` with `NODE_ENV=test` and dummy secrets set as `env`. mongodb-memory-server downloads a MongoDB binary on the first run, so cache its folder (`~/.cache/mongodb-binaries`) to keep the runs fast. Check the current major versions of `actions/checkout` and `actions/setup-node` when writing it.

## fulfillOrder's two writes aren't in a transaction

`fulfillOrder` first marks the order `paid`, then inserts its tickets. If the server crashed between those two writes, the order would be paid with no tickets, and calling `fulfillOrder` again wouldn't fix it (the order is no longer `pending`). Duplicate tickets are still impossible: the unique index on `{ order, number }` guarantees that.

To do: run MongoDB as a replica set (MongoDB Atlas always is; locally, `mongod --replSet`) and wrap both writes in a transaction (`mongoose.startSession()` + `session.withTransaction(...)`), so they succeed or fail together. A simpler alternative is a small repair job that finds paid orders with fewer tickets than `quantity` and inserts the missing numbers (safe thanks to the unique index).

## Reliable email delivery

The ticket email is sent in the background right after the purchase ([server/src/services/orderService.js](server/src/services/orderService.js)). If sending fails (SMTP down, network error), the error is logged and the email is **not retried**. The buyer still has their tickets on the confirmation page, but never gets the email.

To do:

- Record the outcome on the order (`emailSentAt`, `emailError`).
- Send through a job queue with retries and backoff (for example BullMQ with Redis, or a MongoDB-backed queue like Agenda), so a temporary SMTP failure is retried and survives a server restart.
- Add a "Resend tickets" button for organizers on the attendee list.
- In production, use a transactional email provider (Postmark, SendGrid, Amazon SES, Resend...) over SMTP, with SPF/DKIM set up for the sending domain so emails don't land in spam.

## Security: beyond the basics

Step 8 added Zod validation for every input, helmet's security headers, rate limits on login, sign-up and purchase, and one error format. Still open:

- **Check the Content Security Policy on real phones.** In Step 9, every page of the production build (served by Express, with the CSP) was opened in headless Chrome at phone size with no console errors, and the check-in page downloaded and ran the decoder from jsDelivr with a fake camera. Still worth doing once on a real iPhone (Safari) and in Firefox before relying on it at a real door.
- **Rate-limit counts live in memory.** They reset when the server restarts, and with more than one server instance each one counts separately. A shared store (Redis, for example with the `rate-limit-redis` package, which would need approval first) fixes both.
- **Limits are per IP only.** A botnet with many IPs stays under them, and many people behind one network (a university, an office) share one counter. Stronger login protection would also count failures **per account**, add a CAPTCHA after a few failures, and alert on unusual volumes.
- **`trust proxy` assumes exactly one proxy hop** in production ([server/src/app.js](server/src/app.js)). That's right for hosts like Render or Railway. Putting another proxy in front (Cloudflare, for example) needs `2`, or the rate limits see the wrong IP. Check the host's documentation when deploying.
- **Account discovery.** Sign-up says "An account with this email already exists", and a login with an unknown email skips the bcrypt comparison, so it answers slightly faster. Both reveal which emails have accounts. Hiding that would need email verification on sign-up ("check your inbox") and a comparison against a dummy hash for unknown emails.
- **No CSRF tokens.** The API relies on the `SameSite=Lax` cookie (not sent on cross-site POST/PATCH requests) and on JSON bodies (a plain HTML form can't send `application/json`). That's enough for modern browsers. Very old browsers without `SameSite` support would need a CSRF token.
- **No password reset, email verification or account deletion** for organizers.

## Scanner: self-host the decoder, and offline check-in

- **Decoder download.** On browsers without a built-in `BarcodeDetector` (iPhone Safari, Firefox), the scanner library ([@yudiel/react-qr-scanner](https://www.npmjs.com/package/@yudiel/react-qr-scanner), via `barcode-detector` and `zxing-wasm`) downloads its WebAssembly decoder (about 1 MB) from the jsDelivr CDN the first time the camera starts. Chrome on Android has a built-in detector and doesn't need it. To remove the dependency on the CDN, serve the `.wasm` file from our own site: import it with Vite (`zxing-wasm/reader/zxing_reader.wasm?url`) and pass it to `setZXingModuleOverrides({ locateFile })`, exported by the scanner library. That also lets the Content Security Policy in [server/src/app.js](server/src/app.js) drop `https://fastly.jsdelivr.net` from `connect-src`.
- **No offline mode.** Every scan asks the server, so the door needs an internet connection. An offline mode would download the event's list of valid ticket ids to the phone before doors open, check scans against that list (signatures can't be checked on the phone without giving it `QR_SECRET`), and sync check-ins to the server when back online, at the cost of possibly admitting the same ticket at two offline doors.

## Dashboard

- **Live updates by polling.** The event dashboard re-fetches its numbers and attendee list every 10 seconds. Pushing changes from the server (Server-Sent Events or WebSockets) would show check-ins instantly and avoid repeated requests.
- **Attendee list is capped at 100** (alphabetical), with search to find anyone else. Large events need pagination.
- **No export.** A "Download CSV" of attendees (name, email, tickets, checked in) would help organizers.
- **Search** uses an escaped, case-insensitive regex on name and email. That's fine for one event's orders, but it can't use an index efficiently. A large catalog would use a text index or MongoDB Atlas Search.

## Event time zones

Event times are stored as exact instants (UTC) and shown in each **viewer's** local time zone. That's correct when the organizer, buyers and venue share a time zone, which is the case for local club events. A buyer in another country would see the start time converted to their own clock.

To do:

- Add a `timeZone` field to the Event model (an IANA name like `America/New_York`), defaulting to the organizer's browser zone (`Intl.DateTimeFormat().resolvedOptions().timeZone`).
- Interpret the `datetime-local` input in that zone when saving, and format dates with `toLocaleString(undefined, { timeZone: event.timeZone })`.
- The ticket email is formatted on the server, which doesn't know the reader's zone, so it uses the **server's** time zone and always prints the zone name (e.g. "7:30 PM EST"). With `event.timeZone`, [server/src/utils/format.js](server/src/utils/format.js) would pass `timeZone: event.timeZone` instead.

## Currency

All prices are in one currency, set by `CURRENCY` in [client/src/utils/format.js](client/src/utils/format.js) and, for emails, [server/src/utils/format.js](server/src/utils/format.js). The two must be changed together. Supporting several currencies would mean storing a currency code on each event and using each currency's number of decimal places when converting.

## Caching the built files

In production, Express serves `client/dist` with its default headers (revalidate every time). The files in `client/dist/assets/` have a content hash in their names (`index-BkUYIQeK.js`), so they could be cached for a year with `Cache-Control: public, max-age=31536000, immutable`, while `index.html` keeps revalidating so new deploys show up immediately.

## Pagination

The public event list returns at most 50 upcoming events (`.limit(50)` in [server/src/routes/events.js](server/src/routes/events.js)). A larger catalog needs pagination (e.g. `?page=2`, or "load more" based on the last `startsAt`).
