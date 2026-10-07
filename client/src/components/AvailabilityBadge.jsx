import Badge from './Badge.jsx';

const FEW_LEFT = 10;

// "Sold out" or "3 left"; nothing when plenty of tickets remain.
export default function AvailabilityBadge({ ticketsAvailable }) {
  if (ticketsAvailable === 0) {
    return <Badge tone="danger">Sold out</Badge>;
  }
  if (ticketsAvailable <= FEW_LEFT) {
    return <Badge tone="warning">{ticketsAvailable} left</Badge>;
  }
  return null;
}
