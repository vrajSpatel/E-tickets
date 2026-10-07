import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import TextField from '../components/TextField.jsx';
import Button from '../components/Button.jsx';
import Alert from '../components/Alert.jsx';

export default function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  // { email, password } when the server runs with DEMO_MODE=true, otherwise null
  const demoAccount = useApi('/auth/demo-account').data?.account;

  // Once logged in (now or earlier), go where the user was heading, or to their events.
  if (user) {
    return <Navigate to={location.state?.from || '/organizer'} replace />;
  }

  function fillDemoAccount() {
    setForm({ email: demoAccount.email, password: demoAccount.password });
    setError('');
    setFieldErrors({});
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      await login(form.email, form.password);
      // No navigate() here: setting the user re-renders this page, and the <Navigate> above runs.
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold tracking-tight">Organizer login</h1>
      <p className="mt-1 text-sm text-stone-600">Manage your events and check in guests.</p>

      {demoAccount && (
        <div className="mt-6 rounded-lg border border-accent-100 bg-accent-50 p-4">
          <p className="text-sm text-stone-700">
            Just looking around? Log in as a demo organizer with sample events already set up.
          </p>
          <Button variant="secondary" onClick={fillDemoAccount} className="mt-3 w-full">
            Use demo account
          </Button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-lg border border-stone-200 bg-white p-6">
        <Alert>{error}</Alert>
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={handleChange}
          error={fieldErrors.email?.[0]}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={form.password}
          onChange={handleChange}
          error={fieldErrors.password?.[0]}
        />
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Logging in…' : 'Log in'}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-stone-600">
        New organizer?{' '}
        <Link to="/register" state={location.state} className="font-medium text-accent-700 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
