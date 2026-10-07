import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

// Loads data from a GET endpoint when a page opens (and again if `path` changes).
//   const { data, error, loading } = useApi('/events');
// setData lets a page update what it shows after a change, without reloading.
// reload() fetches again; the old data stays on screen until the new data arrives.
export function useApi(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // If the user moves on before the answer arrives, ignore that stale answer,
    // so an old response can never overwrite a newer one.
    let ignore = false;

    setLoading(true);
    setError(null);
    api
      .get(path)
      .then((result) => {
        if (!ignore) setData(result);
      })
      .catch((err) => {
        if (!ignore) setError(err);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [path, reloadCount]);

  // useCallback keeps the same function between renders, so pages can safely
  // list it as an effect dependency (e.g. for a refresh timer).
  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return { data, setData, error, loading, reload };
}
