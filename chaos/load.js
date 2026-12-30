// k6 load test: every iteration opens an event page and buys 1 to 3 tickets for it.
// The event has fewer tickets than the test asks for, so it sells out during the run and
// any overselling would show up. Started by the experiments (see lib.mjs).
import http from 'k6/http';
import { Rate, Trend } from 'k6/metrics';

const BASE = __ENV.BASE_URL;
const RATE = Number(__ENV.RATE);
const SECONDS = Number(__ENV.SECONDS);
const SPIKE = Number(__ENV.SPIKE || 0);

const purchaseOk = new Rate('purchase_ok');
const purchaseTime = new Trend('purchase_time', true);

// Arrival rate: new buyers keep coming at the same speed even when the app gets slow
const shared = { timeUnit: '1s', preAllocatedVUs: 200, maxVUs: 400 };
export const options = {
  scenarios: {
    buyers: SPIKE
      ? {
          ...shared,
          executor: 'ramping-arrival-rate',
          startRate: RATE,
          stages: [
            { target: RATE, duration: '20s' },
            { target: SPIKE, duration: '5s' },
            { target: SPIKE, duration: `${SECONDS - 25}s` },
          ],
        }
      : { ...shared, executor: 'constant-arrival-rate', rate: RATE, duration: `${SECONDS}s` },
  },
  summaryTrendStats: ['med', 'p(95)', 'p(99)', 'max'],
};

const json = { headers: { 'Content-Type': 'application/json' } };

export function setup() {
  const login = http.post(
    `${BASE}/api/auth/login`,
    JSON.stringify({ email: 'demo@example.com', password: 'demo-password' }),
    json,
  );
  // The login cookie is HTTPS-only and this is plain HTTP, so send it by hand
  const auth = { headers: { ...json.headers, Cookie: `token=${login.cookies.token[0].value}` } };
  const created = http.post(
    `${BASE}/api/organizer/events`,
    JSON.stringify({
      title: `Load test ${new Date().toISOString()}`,
      venue: 'k6',
      startsAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      capacity: Number(__ENV.CAPACITY),
      priceCents: 1000,
    }),
    auth,
  );
  const id = created.json('event._id');
  http.patch(`${BASE}/api/organizer/events/${id}/status`, JSON.stringify({ status: 'published' }), auth);
  console.log(`event ${id}`);
  return { id };
}

export default function ({ id }) {
  http.get(`${BASE}/api/events/${id}`, { tags: { name: 'event page' } });

  const started = Date.now();
  const res = http.post(
    `${BASE}/api/orders`,
    JSON.stringify({
      eventId: id,
      buyerName: `Buyer ${__VU}`,
      buyerEmail: `buyer${__VU}@example.com`,
      quantity: 1 + Math.floor(Math.random() * 3),
    }),
    json,
  );
  // 409 is "sold out": the right answer, not a failure
  const ok = res.status === 201 || res.status === 409;
  purchaseOk.add(ok);
  purchaseTime.add(res.timings.duration);
  if (!ok) console.log(`failed ${started} ${Date.now()} ${res.status}`);
}

export function handleSummary({ metrics, state }) {
  const time = metrics.purchase_time.values;
  return {
    stdout: JSON.stringify({
      purchases: metrics.purchase_ok.values.passes + metrics.purchase_ok.values.fails,
      failed: metrics.purchase_ok.values.fails,
      successRate: metrics.purchase_ok.values.rate,
      requestsPerSecond: metrics.http_reqs.values.count / (state.testRunDurationMs / 1000),
      maxBuyersAtOnce: metrics.vus_max.values.max,
      notSent: metrics.dropped_iterations ? metrics.dropped_iterations.values.count : 0,
      p50: time.med,
      p95: time['p(95)'],
      p99: time['p(99)'],
      max: time.max,
    }),
  };
}
