// Runs for any /api URL that no route matched.
export function notFound(req, res) {
  res.status(404).json({ error: 'Not found' });
}

// Express recognises an error handler by its 4 parameters (err, req, res, next).
// Any route that throws (or whose promise rejects) ends up here.
// `next` is unused, but it must be listed or Express won't treat this as an error handler.
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;

  // Unexpected errors are logged in full but never sent to the client,
  // because stack traces can leak details about how the server works.
  if (status === 500) {
    console.error(err);
  }

  res.status(status).json({
    error: status === 500 ? 'Something went wrong' : err.message,
    fields: err.fields,
  });
}
