import { z } from 'zod';
import { HttpError } from '../utils/httpError.js';
import { objectIdSchema } from '../utils/schemas.js';

// Every input the API accepts (JSON body, query string, ids in the URL) is checked
// with a Zod schema before it's used, so handlers only ever see clean, typed data.

// Check `data` against a schema. Returns the cleaned data (trimmed, lowercased,
// unknown keys removed), or throws a 400 with a message for each bad field.
export function parseInput(schema, data) {
  const result = schema.safeParse(data ?? {});

  if (!result.success) {
    const { fieldErrors } = z.flattenError(result.error);
    throw new HttpError(400, 'Please check the form and try again', fieldErrors);
  }

  return result.data;
}

// Route middleware: check req.body before the handler runs.
//   router.post('/login', validate(loginSchema), handler)
// Query strings are checked with parseInput(schema, req.query) inside the handler instead,
// because in Express 5 req.query is read-only and middleware can't replace it.
export function validate(schema) {
  return (req, res, next) => {
    req.body = parseInput(schema, req.body);
    next();
  };
}

// Route middleware for URLs with an :id, like /api/events/:id.
// A malformed id can't match any document, so answer 404 straight away instead of
// letting Mongoose throw a CastError (which would become a 500).
export function validateId(req, res, next) {
  if (!objectIdSchema.safeParse(req.params.id).success) {
    throw new HttpError(404, 'Not found');
  }
  next();
}
