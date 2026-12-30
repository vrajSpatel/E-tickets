import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../fixtures.js';
import { AuthPage } from '../pages/AuthPage.js';
import { CheckInPage } from '../pages/CheckInPage.js';

async function expectNoSeriousIssues(page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations
    .filter(({ impact }) => ['serious', 'critical'].includes(impact))
    .map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(', ')}`);
  expect(serious).toEqual([]);
}

const publicPages = {
  home: () => '/',
  event: (event) => `/events/${event._id}`,
  order: (event, order) => order.link,
  login: () => '/login',
  register: () => '/register',
  'not found': () => '/nothing-here',
};
const organizerPages = {
  'my events': () => '/organizer',
  'new event': () => '/organizer/events/new',
  dashboard: (event) => `/organizer/events/${event._id}`,
  'edit event': (event) => `/organizer/events/${event._id}/edit`,
};

async function scan(page, organizer, getPath) {
  const event = await organizer.createEvent({ capacity: 8 });
  const order = await organizer.sell(event);
  await page.goto(getPath(event, order));
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Loading')).toHaveCount(0);
  await expectNoSeriousIssues(page);
}

for (const [name, getPath] of Object.entries(publicPages)) {
  test(`TC-47 no serious accessibility issues: ${name}`, ({ page, organizer }) => scan(page, organizer, getPath));
}
for (const [name, getPath] of Object.entries(organizerPages)) {
  test(`TC-47 no serious accessibility issues: ${name}`, ({ organizerPage, organizer }) =>
    scan(organizerPage, organizer, getPath));
}

test('TC-47 no serious accessibility issues: the three check-in results', async ({ organizerPage: page, organizer }) => {
  const event = await organizer.createEvent();
  const { codes } = await organizer.sell(event);
  const door = new CheckInPage(page);
  await door.open(event);

  for (const [code, result] of [[codes[0], 'Valid'], [codes[0], 'Already used'], ['fake', 'Invalid']]) {
    await door.checkIn(code);
    await expect(door.result).toContainText(result);
    await expectNoSeriousIssues(page);
  }
});

test('TC-48 screen readers hear the hint and the error of a field', async ({ page }) => {
  const auth = new AuthPage(page);
  await page.goto('/register');
  await expect(auth.password).toHaveAccessibleDescription('At least 8 characters');

  await page.goto('/login');
  await auth.logIn({ email: 'olivia@example', password: 'whatever' });
  await expect(auth.email).toHaveAccessibleDescription('Enter a valid email address');
});
