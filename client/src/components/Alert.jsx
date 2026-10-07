// A red error box. Renders nothing when there's no message.
// With onRetry, it also has a "Try again" button, for data that failed to load.
export default function Alert({ children, onRetry }) {
  if (!children) return null;

  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
    >
      <span>{children}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="shrink-0 font-medium underline hover:no-underline">
          Try again
        </button>
      )}
    </div>
  );
}
