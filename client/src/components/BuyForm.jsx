import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api.js';
import TextField from './TextField.jsx';
import SelectField from './SelectField.jsx';
import Button from './Button.jsx';
import Alert from './Alert.jsx';
import { formatPrice } from '../utils/format.js';

const MAX_PER_ORDER = 5;

// The ticket purchase form on the event page.
// `onConflict` is called when fewer tickets are left than the page shows.
export default function BuyForm({ event, onConflict }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ quantity: '1', buyerName: '', buyerEmail: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const maxQuantity = Math.min(MAX_PER_ORDER, event.ticketsAvailable);
  const quantityOptions = Array.from({ length: maxQuantity }, (_, index) => ({
    value: String(index + 1),
    label: String(index + 1),
  }));
  const quantity = Math.min(Number(form.quantity), maxQuantity);
  const totalCents = event.priceCents * quantity;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      const { orderId, accessToken } = await api.post('/orders', {
        eventId: event._id,
        quantity,
        buyerName: form.buyerName,
        buyerEmail: form.buyerEmail,
      });
      navigate(`/orders/${orderId}?token=${accessToken}`);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
      setSubmitting(false);
      if (err.status === 409) onConflict();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      <Alert>{error}</Alert>
      <SelectField
        label="Tickets"
        name="quantity"
        options={quantityOptions}
        value={quantity}
        onChange={handleChange}
        error={fieldErrors.quantity?.[0]}
      />
      <TextField
        label="Your name"
        name="buyerName"
        autoComplete="name"
        required
        maxLength={100}
        value={form.buyerName}
        onChange={handleChange}
        error={fieldErrors.buyerName?.[0]}
      />
      <TextField
        label="Email"
        name="buyerEmail"
        type="email"
        autoComplete="email"
        required
        hint="Your tickets will be sent here"
        value={form.buyerEmail}
        onChange={handleChange}
        error={fieldErrors.buyerEmail?.[0]}
      />

      <div className="flex items-center justify-between border-t border-stone-200 pt-4">
        <span className="text-sm text-stone-600">Total</span>
        <span className="text-lg font-semibold">{formatPrice(totalCents)}</span>
      </div>

      <div>
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Confirming…' : 'Confirm order'}
        </Button>
        <p className="mt-2 text-center text-xs text-stone-500">Payment integration coming soon.</p>
      </div>
    </form>
  );
}
