import { useEffect, useState } from 'react';

// Returns `value`, but only after it has stopped changing for `delay` ms.
// Used for search boxes: typing "sam" sends one request, not three.
export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    // A new keystroke cancels the pending update and starts the wait again
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
