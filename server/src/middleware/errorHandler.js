import { STATUS_CODES } from 'node:http';
import mongoose from 'mongoose';
import { dbErrors } from '../metrics.js';
import { HttpError } from '../utils/httpError.js';

// Every error response from the API has the same shape:
//   { "error": "A message a person can read" }
//   { "error": "Please check the form and try again", "fields": { "email": ["Enter a valid email address"] } }

// Runs for any /api URL that no route matched.
export function notFound() {
  throw new HttpError(404, 'Not found');
}

// Express recognises an error handler by its 4 parameters (err, req, res, next).
// Any route or middleware that throws (or whose promise rejects) ends up here.
export function errorHandler(err, req, res, next) {
  // If part of the response was already sent, it's too late to send JSON:
  // hand over to Express's built-in handler, which closes the connection.
  if (res.headersSent) {
    return next(err);
  }

  let status = 500;
  let message = 'Something went wrong';
  let fields;

  if (err instanceof HttpError) {
    // Errors we threw on purpose: the message is written for users.
    status = err.status;
    message = err.message;
    fields = err.fields;
  } else if (err.status >= 400 && err.status < 500) {
    // Client errors raised by libraries, like express.json() given broken JSON (400)
    // or a body that's too large (413). Their messages are technical, so send the
    // standard text for the status instead ("Bad Request", "Payload Too Large").
    status = err.status;
    message = STATUS_CODES[status];
  } else {
    // Anything else is a bug. Log it in full on the server, but never send the details:
    // stack traces and database errors leak how the server works.
    req.log.error(err);
    if (err instanceof mongoose.mongo.MongoError || err instanceof mongoose.Error) {
      dbErrors.inc();
    }
  }

  res.status(status).json({ error: message, fields });
}
