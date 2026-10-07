import { z } from 'zod';

// Zod rules used by more than one route.

// Trim and lowercase first, then check the format, so " Sam@Mail.com " is accepted as "sam@mail.com".
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));

// A MongoDB ObjectId as text: exactly 24 hexadecimal characters.
export const objectIdPattern = /^[0-9a-f]{24}$/i;
export const objectIdSchema = z.string().regex(objectIdPattern, 'Invalid id');
