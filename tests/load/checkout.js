// k6: buyers browse and buy while the number of buyers grows.
// There are fewer tickets than buyers want, so overselling would show up at the end.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const BASE = __ENV.BASE_URL;
const MAX_BUYERS = Number(__ENV.BUYERS || 100);
const CAPACITY = Number(__ENV.CAPACITY || 3000);
const json = { 'Content-Type': 'application/json' };

const purchaseFailed = new Rate('purchase_failed');

export const options = {
  stages: [
    { target: MAX_BUYERS / 4, duration: '10s' },
    { target: MAX_BUYERS / 2, duration: '15s' },
    { target: MAX_BUYERS, duration: '15s' },
    { target: MAX_BUYERS, duration: '15s' },
    { target: 0, duration: '5s' },
  ],
  thresholds: {
    'http_req_duration{name:browse}': ['p(95)<300'],
    'http_req_duration{name:buy}': ['p(95)<500'],
    purchase_failed: ['rate<0.01'],
    'checks{check:never oversold}': ['rate==1'],
  },
};

// The purchase limit counts per address, so every buyer brings a new one
const headers = () => ({ ...json, 'X-Forwarded-For': [0, 0, 0].reduce((ip) => `${ip}.${Math.floor(Math.random() * 256)}`, '10') });

export function setup() {
  const user = { name: 'k6', email: `k6-${Date.now()}@example.com`, password: 'load-test-1' };
  const login = http.post(`${BASE}/api/auth/register`, JSON.stringify(user), { headers: headers() });
  const auth = { headers: { ...json, Cookie: `token=${login.cookies.token[0].value}` } };
  const event = { title: 'Load test', venue: 'k6', startsAt: '2040-01-01T00:00:00Z', capacity: CAPACITY, priceCents: 1000 };
  const url = `${BASE}/api/organizer/events`;
  const id = http.post(url, JSON.stringify(event), auth).json('event._id');
  http.patch(`${url}/${id}/status`, JSON.stringify({ status: 'published' }), auth);
  return { id, auth };
}

export default function ({ id }) {
  http.get(`${BASE}/api/events/${id}`, { tags: { name: 'browse' } });
  sleep(Math.random());

  const order = { eventId: id, buyerName: 'Load Buyer', buyerEmail: 'load@example.com', quantity: 1 + Math.floor(Math.random() * 3) };
  const res = http.post(`${BASE}/api/orders`, JSON.stringify(order), { headers: headers(), tags: { name: 'buy' } });
  // 409 is "sold out": the right answer, not a failure
  purchaseFailed.add(res.status !== 201 && res.status !== 409);
  sleep(Math.random());
}

export function teardown({ id, auth }) {
  const { stats } = http.get(`${BASE}/api/organizer/events/${id}/dashboard`, auth).json();
  console.log(`${stats.ticketsSold} tickets sold of ${stats.capacity} in ${stats.orders} orders`);
  check(stats, { 'never oversold': ({ ticketsSold, capacity }) => ticketsSold <= capacity });
}
