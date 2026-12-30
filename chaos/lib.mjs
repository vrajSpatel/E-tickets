import { execFileSync, spawn } from 'node:child_process';
import { openSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

export { sleep };

export function kubectl(...args) {
  return execFileSync('kubectl', ['--context', 'kind-chaos-day', ...args], { encoding: 'utf8' }).trim();
}

export const kube = (...args) => kubectl('-n', 'e-tickets', ...args);

export function log(message) {
  console.log(`${new Date().toISOString().slice(11, 19)}  ${message}`);
}

export function readyReplicas() {
  return Number(kube('get', 'deploy', 'api', '-o', 'jsonpath={.status.readyReplicas}') || 0);
}

// Pods that can still be broken: running and not already on their way out
export function apiPods() {
  return JSON.parse(kube('get', 'pods', '-l', 'app=api', '-o', 'json')).items.filter(
    (pod) => pod.status.phase === 'Running' && !pod.metadata.deletionTimestamp,
  );
}

export async function waitUntil(check, timeoutSeconds = 180) {
  const start = Date.now();
  while (!(await check())) {
    if (Date.now() - start > timeoutSeconds * 1000) throw new Error(`gave up after ${timeoutSeconds}s`);
    await sleep(500);
  }
  return (Date.now() - start) / 1000;
}

// Starts k6 in a container on the cluster's network. Resolves once buyers are arriving.
export async function startLoad({ rate = 30, seconds, spike }) {
  const buyers = spike ? spike * seconds : rate * seconds;
  const capacity = Math.round(buyers * 2 * 0.7); // 2 tickets per buyer on average, enough for 70% of them
  const env = { BASE_URL: 'http://chaos-day-control-plane:30080', RATE: rate, SECONDS: seconds, CAPACITY: capacity };
  if (spike) env.SPIKE = spike;

  const k6 = spawn(
    'docker',
    [
      ...['run', '--rm', '-i', '--network', 'kind'],
      ...Object.entries(env).flatMap(([key, value]) => ['-e', `${key}=${value}`]),
      ...['grafana/k6', 'run', '--quiet', '--log-format', 'raw', '-'],
    ],
    { stdio: [openSync(fileURLToPath(new URL('load.js', import.meta.url))), 'pipe', 'pipe'] },
  );
  let summary = '';
  let messages = '';
  k6.stdout.on('data', (chunk) => (summary += chunk));
  k6.stderr.on('data', (chunk) => (messages += chunk));
  const finished = new Promise((resolve) => k6.on('close', resolve));

  await waitUntil(() => messages.includes('event ') || k6.exitCode !== null, 60);
  const eventId = messages.match(/event (\w{24})/)?.[1];
  if (!eventId) throw new Error(`k6 did not start:\n${messages}`);
  log(`load started: ${rate} buyers/s${spike ? `, then ${spike}/s` : ''} for ${seconds}s, ${capacity} tickets`);

  return {
    async finish() {
      await finished;
      const failures = [...messages.matchAll(/failed (\d+) (\d+) (\d+)/g)].map(([, start, end, status]) => ({
        start: Number(start),
        end: Number(end),
        status,
      }));
      return { ...JSON.parse(summary), failures, ...countTickets(eventId) };
    },
  };
}

// Counts tickets in the database itself, not from what the API says
function countTickets(eventId) {
  const script = `
    const id = ObjectId('${eventId}');
    const event = db.events.findOne({ _id: id });
    const paid = db.orders.aggregate([{ $match: { event: id, status: 'paid' } }, { $group: { _id: 0, n: { $sum: '$quantity' } } }]).toArray();
    print(JSON.stringify({ capacity: event.capacity, left: event.ticketsAvailable, tickets: db.tickets.countDocuments({ event: id }), paid: paid[0]?.n ?? 0 }));`;
  const count = JSON.parse(kube('exec', 'mongo-0', '--', 'mongosh', '--quiet', 'event-ticketing', '--eval', script));
  return {
    ...count,
    oversold: Math.max(0, Math.max(count.tickets, count.paid) - count.capacity),
    paidWithoutTicket: count.paid - count.tickets,
    // Taken off sale by a purchase that was cut off before it finished
    stuck: count.capacity - count.left - count.paid,
  };
}

// Seconds from the moment something broke until the last failed purchase
export function secondsUntilHealthy(failures, brokenAt) {
  const ends = failures.map((failure) => failure.end).filter((end) => end >= brokenAt);
  return ends.length ? (Math.max(...ends) - brokenAt) / 1000 : 0;
}

export function report(result, extra) {
  const { failures, ...numbers } = result;
  const statuses = {};
  for (const { status } of failures) statuses[status] = (statuses[status] ?? 0) + 1;
  console.log(JSON.stringify({ ...numbers, failedByStatus: statuses, ...extra }, null, 2));
  if (result.oversold > 0) {
    console.log('OVERSOLD: more tickets exist than the event has seats');
    process.exitCode = 1;
  }
}
