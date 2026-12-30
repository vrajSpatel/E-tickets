import { test, expect } from '../fixtures.js';
import { buildUser } from '../factories.js';

test('TC-30 sign-up explains each bad field', async ({ request }) => {
  const res = await request.post('/api/auth/register', { data: { name: ' ', email: 'nope', password: 'short' } });

  expect(res.status()).toBe(400);
  expect((await res.json()).fields).toEqual({
    name: ['Name is required'],
    email: ['Enter a valid email address'],
    password: ['Password must be at least 8 characters'],
  });
});

// bcrypt ignores everything after 72 bytes, and "é" is 2 bytes
test('TC-31 a password bcrypt would cut off is refused', async ({ request }) => {
  const res = await request.post('/api/auth/register', { data: buildUser({ password: 'é'.repeat(40) }) });

  expect(res.status()).toBe(400);
  expect((await res.json()).fields.password).toHaveLength(1);
});

test('TC-32 the login cookie is hidden from scripts and the password hash is never sent', async ({
  request,
  organizer,
}) => {
  const res = await request.post('/api/auth/login', { data: organizer.user });

  expect(res.status()).toBe(200);
  expect(res.headers()['set-cookie']).toMatch(/^token=.*HttpOnly; SameSite=Lax/);
  expect(Object.keys((await res.json()).user)).not.toContain('passwordHash');
});

test('TC-33 a wrong password and an unknown email get the same answer', async ({ request, organizer }) => {
  const wrongPassword = await request.post('/api/auth/login', { data: { ...organizer.user, password: 'wrong-one' } });
  const unknownEmail = await request.post('/api/auth/login', { data: buildUser() });

  expect(wrongPassword.status()).toBe(401);
  expect(unknownEmail.status()).toBe(401);
  expect(await wrongPassword.json()).toEqual(await unknownEmail.json());
});

test('TC-34 guessing passwords is stopped after 10 tries', async ({ request }) => {
  const guess = () => request.post('/api/auth/login', { data: { email: 'someone@example.com', password: 'guess' } });
  for (let i = 0; i < 10; i++) expect((await guess()).status()).toBe(401);

  const blocked = await guess();
  expect(blocked.status()).toBe(429);
  expect(Number(blocked.headers()['retry-after'])).toBeGreaterThan(0);
});

test('TC-35 logging out ends the session', async ({ request, organizer }) => {
  const me = async () => (await (await request.get('/api/auth/me')).json()).user;
  expect((await me()).email).toBe(organizer.user.email);

  expect((await request.post('/api/auth/logout')).status()).toBe(204);
  expect(await me()).toBeNull();
});
