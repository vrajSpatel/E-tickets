import { Link, useNavigate } from 'react-router';
import { api } from '../../api.js';
import EventForm from '../../components/EventForm.jsx';

export default function NewEventPage() {
  const navigate = useNavigate();

  async function handleCreate(values) {
    const { event } = await api.post('/organizer/events', values);
    navigate(`/organizer/events/${event._id}`);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/organizer" className="text-sm text-stone-600 hover:text-stone-900">
        ← My events
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">New event</h1>
      <p className="mt-1 text-stone-600">New events are saved as drafts. Publish when you're ready to sell.</p>

      <div className="mt-6">
        <EventForm submitLabel="Create event" onSubmit={handleCreate} />
      </div>
    </div>
  );
}
