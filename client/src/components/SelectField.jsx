// A labelled <select>. `options` is a list of { value, label }.
export default function SelectField({ label, options, error, ...selectProps }) {
  const id = selectProps.id || selectProps.name;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-stone-700">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-note` : undefined}
        className={`mt-1 block w-full rounded-md border bg-white px-3 py-2 text-base
          focus:outline-none focus:ring-2 focus:ring-accent-500
          ${error ? 'border-red-400' : 'border-stone-300'}`}
        {...selectProps}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${id}-note`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
