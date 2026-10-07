// The big colored answer at the door. Full class names so Tailwind can find them.
const styles = {
  valid: 'bg-green-600 text-white',
  used: 'bg-amber-400 text-stone-950',
  invalid: 'bg-red-600 text-white',
};

function formatTime(date) {
  return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// `outcome` is the server's answer: { result: 'valid' | 'used' | 'invalid', ticket }
export default function CheckInResult({ outcome }) {
  const { result, ticket } = outcome;

  const title = {
    valid: 'Valid — checked in',
    used: `Already used at ${ticket ? formatTime(ticket.checkedInAt) : ''}`,
    invalid: 'Invalid ticket',
  }[result];

  return (
    <div role="status" aria-live="assertive" className={`rounded-lg p-6 text-center ${styles[result]}`}>
      <p className="text-3xl font-bold leading-tight">{title}</p>
      {ticket && (
        <p className="mt-2 text-lg">
          {ticket.holderName} · Ticket {ticket.number}
        </p>
      )}
      {result === 'invalid' && <p className="mt-2 text-lg">Not a ticket for this event. Don't let them in.</p>}
    </div>
  );
}
