import { test as base, expect } from '@playwright/test';
import { buildEvent, buildOrder, buildUser, randomIp } from './factories.js';

// An organizer account, driven through the API. `request` keeps its own login cookie.
class Organizer {
  constructor(request, user) {
    this.request = request;
    this.user = user;
  }

  static async signUp(request) {
    const user = buildUser();
    const res = await request.post('/api/auth/register', { data: user });
    expect(res.status()).toBe(201);
    return new Organizer(request, user);
  }

  async createDraft(overrides) {
    const res = await this.request.post('/api/organizer/events', { data: buildEvent(overrides) });
    expect(res.status()).toBe(201);
    return (await res.json()).event;
  }

  async createEvent(overrides) {
    const draft = await this.createDraft(overrides);
    return this.update(`${draft._id}/status`, { status: 'published' });
  }

  async update(path, data) {
    const res = await this.request.patch(`/api/organizer/events/${path}`, { data });
    expect(res.status()).toBe(200);
    return (await res.json()).event;
  }

  // Buys tickets and returns the order's link and its ticket codes
  async sell(event, overrides) {
    const bought = await this.request.post('/api/orders', { data: buildOrder(event, overrides) });
    expect(bought.status()).toBe(201);
    const { orderId, accessToken } = await bought.json();
    const link = `/orders/${orderId}?token=${accessToken}`;
    const { tickets } = await (await this.request.get(`/api${link}`)).json();
    return { orderId, link, codes: tickets.map((ticket) => ticket.code) };
  }
}

export const test = base.extend({
  extraHTTPHeaders: async ({}, use) => use({ 'X-Forwarded-For': randomIp() }),

  organizer: async ({ request }, use) => use(await Organizer.signUp(request)),

  // A second organizer with a separate cookie jar
  otherOrganizer: async ({ playwright, baseURL }, use) => {
    const request = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { 'X-Forwarded-For': randomIp() },
    });
    await use(await Organizer.signUp(request));
    await request.dispose();
  },

  // A browser page that is already logged in as `organizer`
  organizerPage: async ({ page, organizer }, use) => {
    const { cookies } = await organizer.request.storageState();
    await page.context().addCookies(cookies);
    await use(page);
  },
});

export { expect };
