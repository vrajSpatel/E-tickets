// A labelled input with an optional hint and error message.
// Any other props (type, name, value, onChange, required...) go straight to the <input>.
export default function TextField({ label, hint, error, ...inputProps }) {
  const id = inputProps.id || inputProps.name;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-stone-700">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        // text-base (16px) stops iPhones from zooming in when the input is focused
        className={`mt-1 block w-full rounded-md border bg-white px-3 py-2 text-base
          focus:outline-none focus:ring-2 focus:ring-accent-500
          ${error ? 'border-red-400' : 'border-stone-300'}`}
        {...inputProps}
      />
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
      {!error && hint && <p className="mt-1 text-sm text-stone-500">{hint}</p>}
    </div>
  );
}
