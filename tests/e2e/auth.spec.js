import { test, expect } from '../fixtures.js';
import { buildUser } from '../factories.js';
import { AuthPage } from '../pages/AuthPage.js';

test('TC-01 signing up opens an empty My events page', async ({ page }) => {
  const user = buildUser();
  await new AuthPage(page).signUp(user);

  await expect(page).toHaveURL('/organizer');
  await expect(page.getByText(`Signed in as ${user.name}`)).toBeVisible();
  await expect(page.getByText("You haven't created any events yet.")).toBeVisible();
});

test('TC-02 a password under 8 characters is not accepted', async ({ page }) => {
  const auth = new AuthPage(page);
  await auth.signUp(buildUser({ password: 'short12' }));

  await expect(page).toHaveURL('/register');
  expect(await auth.password.evaluate((input) => input.validity.valid)).toBe(false);
});

test('TC-03 signing up with a used email shows why it failed', async ({ page, organizer }) => {
  const auth = new AuthPage(page);
  await auth.signUp(organizer.user);

  await expect(auth.error).toHaveText('An account with this email already exists');
});

test('TC-04 logging in and out', async ({ page, organizer }) => {
  const auth = new AuthPage(page);
  await page.goto('/login');
  await auth.logIn(organizer.user);
  await expect(page).toHaveURL('/organizer');

  await auth.logOutButton.click();
  await expect(page.getByRole('link', { name: 'Organizer login' })).toBeVisible();

  await page.goto('/organizer');
  await expect(page).toHaveURL('/login');
});

test('TC-05 a wrong password shows an error and keeps the email', async ({ page, organizer }) => {
  const auth = new AuthPage(page);
  await page.goto('/login');
  await auth.logIn({ email: organizer.user.email, password: 'wrong-password' });

  await expect(auth.error).toHaveText('Incorrect email or password');
  await expect(auth.email).toHaveValue(organizer.user.email);
});

test('TC-06 after logging in you land on the page you asked for', async ({ page, organizer }) => {
  await page.goto('/organizer/events/new');
  await expect(page).toHaveURL('/login');

  await new AuthPage(page).logIn(organizer.user);
  await expect(page).toHaveURL('/organizer/events/new');
});

test('TC-07 an expired session goes back to the login page', async ({ organizerPage: page, organizer }) => {
  const event = await organizer.createEvent();
  await page.goto('/organizer');
  await expect(page.getByRole('heading', { name: event.title })).toBeVisible();

  await page.context().clearCookies();
  await page.getByRole('link', { name: 'Dashboard' }).click();

  await expect(page).toHaveURL('/login');
  await new AuthPage(page).logIn(organizer.user);
  await expect(page).toHaveURL(`/organizer/events/${event._id}`);
});

test('TC-08 a logout that fails does not pretend to work', async ({ organizerPage: page }) => {
  await page.goto('/organizer');
  await page.route('**/api/auth/logout', (route) => route.abort());
  await page.getByRole('button', { name: 'Log out' }).click();

  await expect(page.getByRole('alert')).toContainText("Can't reach the server");
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
});
