// An error that knows which HTTP status to send.
// Throw it anywhere in a route or service; the error handler turns it into a JSON response.
//   throw new HttpError(404, 'Event not found');
export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields; // optional per-field messages, e.g. { email: ['Enter a valid email'] }
  }
}
