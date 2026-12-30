// The public event page with the purchase form
export class EventPage {
  constructor(page) {
    this.page = page;
    this.quantity = page.getByLabel('Tickets');
    this.name = page.getByLabel('Your name');
    this.email = page.getByLabel('Email');
    this.confirm = page.getByRole('button', { name: 'Confirm order' });
    this.error = page.getByRole('alert');
  }

  async open(event) {
    await this.page.goto(`/events/${event._id}`);
  }

  async buy({ quantity = 1, name = 'Ben Buyer', email = 'ben@example.com' } = {}) {
    await this.quantity.selectOption(String(quantity));
    await this.name.fill(name);
    await this.email.fill(email);
    await this.confirm.click();
  }
}
