import { z } from 'zod';
import { HttpError } from '../utils/httpError.js';

// Route middleware: check req.body against a Zod schema before the handler runs.
//   router.post('/login', validate(loginSchema), handler)
// On success, req.body is replaced with the cleaned data (trimmed, lowercased, unknown keys removed).
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error);
      throw new HttpError(400, 'Please check the form and try again', fieldErrors);
    }

    req.body = result.data;
    next();
  };
}
