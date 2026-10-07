import { useAuth } from '../../auth/AuthContext.jsx';

// The organizer's home. Event management is added in the Events step.
export default function MyEventsPage() {
  const { user } = useAuth();

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">My events</h1>
      <p className="mt-1 text-stone-600">Signed in as {user.name}</p>

      <div className="mt-6 rounded-lg border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
        You haven't created any events yet.
      </div>
    </div>
  );
}
