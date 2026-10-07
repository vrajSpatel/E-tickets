import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../../api.js';
import { useApi } from '../../hooks/useApi.js';
import EventForm from '../../components/EventForm.jsx';
import Loading from '../../components/Loading.jsx';
import Alert from '../../components/Alert.jsx';

export default function EditEventPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useApi(`/organizer/events/${id}`);

  async function handleSave(values) {
    await api.patch(`/organizer/events/${id}`, values);
    navigate(`/organizer/events/${id}`);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link to={`/organizer/events/${id}`} className="text-sm text-stone-600 hover:text-stone-900">
        ← Dashboard
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Edit event</h1>

      <div className="mt-6">
        {loading && <Loading />}
        {error?.status === 404 && <Alert>Event not found.</Alert>}
        {error && error.status !== 404 && <Alert onRetry={reload}>{error.message}</Alert>}
        {data && <EventForm event={data.event} submitLabel="Save changes" onSubmit={handleSave} />}
      </div>
    </div>
  );
}
