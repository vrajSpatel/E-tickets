// The door scanner. Test browsers have no camera, so codes are typed.
export class CheckInPage {
  constructor(page) {
    this.page = page;
    this.code = page.getByLabel('Or type the ticket code');
    this.submit = page.getByRole('button', { name: 'Check in' });
    this.result = page.getByRole('status');
    this.error = page.getByRole('alert');
  }

  async open(event) {
    await this.page.goto(`/organizer/events/${event._id}/checkin`);
  }

  async checkIn(code) {
    await this.code.fill(code);
    await this.submit.click();
  }
}
