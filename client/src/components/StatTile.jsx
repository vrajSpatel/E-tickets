// One headline number on the dashboard: a label, a value, optional "of 120" detail,
// and an optional meter when the value is part of a whole (sold vs capacity).
export default function StatTile({ label, value, detail, meter }) {
  const percent = meter && meter.max > 0 ? Math.min(100, Math.round((meter.value / meter.max) * 100)) : 0;

  return (
    <div className="rounded-lg border border-stone-200 bg-white p-4">
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-1">
        <span className="text-2xl font-semibold">{value}</span>
        {detail && <span className="ml-1 text-sm text-stone-500">{detail}</span>}
      </p>
      {meter && (
        // The track is a lighter step of the same color as the fill
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={meter.max}
          aria-valuenow={meter.value}
          className="mt-3 h-2 overflow-hidden rounded-full bg-accent-100"
        >
          {/* Width depends on data, so it's an inline style: Tailwind only knows fixed classes */}
          <div className="h-full rounded-full bg-accent-600" style={{ width: `${percent}%` }} />
        </div>
      )}
    </div>
  );
}
