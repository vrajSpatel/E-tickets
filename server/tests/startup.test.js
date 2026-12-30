import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Runs the real server process, started before its database exists.

async function freePort() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function waitFor(check) {
  while (!(await check().catch(() => false))) await sleep(200);
}

test('the API waits for the database, then becomes ready', async () => {
  const [port, mongoPort] = [await freePort(), await freePort()];
  const url = `http://127.0.0.1:${port}`;
  const api = spawn(process.execPath, ['src/index.js'], {
    env: {
      ...process.env,
      PORT: port,
      MONGODB_URI: `mongodb://127.0.0.1:${mongoPort}/test?serverSelectionTimeoutMS=500`,
      LOG_LEVEL: 'info',
    },
  });
  let output = '';
  api.stdout.on('data', (chunk) => (output += chunk));
  let mongo;

  try {
    await waitFor(() => fetch(`${url}/healthz`).then((res) => res.ok));
    expect((await fetch(`${url}/readyz`)).status).toBe(503);
    await waitFor(async () => output.includes('retrying'));

    mongo = await MongoMemoryServer.create({ instance: { port: mongoPort } });
    await waitFor(() => fetch(`${url}/readyz`).then((res) => res.ok));

    const res = await fetch(`${url}/api/events`, { headers: { 'X-Request-Id': 'abc-123' } });
    expect(res.headers.get('x-request-id')).toBe('abc-123');
    await waitFor(async () => output.includes('abc-123'));

    const logs = output.trim().split('\n').map((line) => JSON.parse(line));
    expect(logs.find((log) => log.req?.id === 'abc-123')).toMatchObject({
      req: { method: 'GET', url: '/api/events' },
      res: { statusCode: 200 },
    });
  } finally {
    api.kill();
    await mongo?.stop();
  }
}, 60_000);
