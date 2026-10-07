import { useState } from 'react';
import TextField from './TextField.jsx';
import Button from './Button.jsx';
import Alert from './Alert.jsx';
import { CURRENCY, centsToDollars, dollarsToCents, toDateTimeInputValue } from '../utils/format.js';

// Form inputs always hold strings. These two functions convert between
// what the inputs show and what the API expects.
function toFormValues(event) {
  if (!event) {
    return { title: '', description: '', venue: '', startsAt: '', capacity: '', price: '' };
  }
  return {
    title: event.title,
    description: event.description,
    venue: event.venue,
    startsAt: toDateTimeInputValue(event.startsAt),
    capacity: String(event.capacity),
    price: centsToDollars(event.priceCents),
  };
}

function toApiValues(form) {
  return {
    title: form.title,
    description: form.description,
    venue: form.venue,
    // The input holds local time ("2026-11-20T19:30"); the API stores an exact moment in UTC
    startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : '',
    capacity: Number(form.capacity),
    priceCents: dollarsToCents(form.price),
  };
}

// Shared by the "New event" and "Edit event" pages.
// `onSubmit` receives the API values and should throw (an ApiError) if saving fails.
export default function EventForm({ event, submitLabel, onSubmit }) {
  const [form, setForm] = useState(() => toFormValues(event));
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      await onSubmit(toApiValues(form));
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
      setSubmitting(false);
    }
  }

  const ticketsSold = event?.ticketsSold ?? 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-stone-200 bg-white p-4 sm:p-6">
      <Alert>{error}</Alert>

      <TextField
        label="Title"
        name="title"
        required
        maxLength={120}
        value={form.title}
        onChange={handleChange}
        error={fieldErrors.title?.[0]}
      />
      <TextField
        label="Description"
        name="description"
        multiline
        rows={5}
        maxLength={5000}
        value={form.description}
        onChange={handleChange}
        error={fieldErrors.description?.[0]}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Venue"
          name="venue"
          required
          maxLength={200}
          value={form.venue}
          onChange={handleChange}
          error={fieldErrors.venue?.[0]}
        />
        <TextField
          label="Date and time"
          name="startsAt"
          type="datetime-local"
          required
          value={form.startsAt}
          onChange={handleChange}
          error={fieldErrors.startsAt?.[0]}
        />
        <TextField
          label="Capacity"
          name="capacity"
          type="number"
          inputMode="numeric"
          min={Math.max(1, ticketsSold)}
          step={1}
          required
          value={form.capacity}
          onChange={handleChange}
          hint={ticketsSold > 0 ? `${ticketsSold} tickets sold, so it can't go below that` : undefined}
          error={fieldErrors.capacity?.[0]}
        />
        <TextField
          label={`Ticket price (${CURRENCY})`}
          name="price"
          type="number"
          inputMode="decimal"
          min={0}
          step={0.01}
          required
          value={form.price}
          onChange={handleChange}
          hint="Use 0 for a free event"
          error={fieldErrors.priceCents?.[0]}
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
          {submitting ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
