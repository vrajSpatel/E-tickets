// The "New event" and "Edit event" pages share one form
export class EventFormPage {
  constructor(page) {
    this.page = page;
    this.title = page.getByLabel('Title');
    this.venue = page.getByLabel('Venue');
    this.startsAt = page.getByLabel('Date and time');
    this.capacity = page.getByLabel('Capacity');
    this.price = page.getByLabel('Ticket price');
    this.create = page.getByRole('button', { name: 'Create event' });
    this.save = page.getByRole('button', { name: 'Save changes' });
  }

  async fill({ title, venue, startsAt, capacity, price }) {
    await this.title.fill(title);
    await this.venue.fill(venue);
    await this.startsAt.fill(startsAt);
    await this.capacity.fill(capacity);
    await this.price.fill(price);
  }
}
