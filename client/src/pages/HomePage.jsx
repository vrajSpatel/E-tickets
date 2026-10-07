// Public home page. The list of upcoming events is added in the Events step.
export default function HomePage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Upcoming events</h1>
      <p className="mt-1 text-stone-600">Get your tickets and skip the queue at the door.</p>

      <div className="mt-6 rounded-lg border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
        No upcoming events yet. Check back soon.
      </div>
    </div>
  );
}
