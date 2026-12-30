// A small wrapper around fetch for talking to our API.
// The API is on the same origin as the page, so the browser sends the login cookie
// with every request automatically (fetch's default is credentials: 'same-origin').

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields; // per-field messages from validation, e.g. { email: ['...'] }
  }
}

// Called when the server says the login is missing or expired (set by AuthProvider)
let onUnauthorized = () => {};
export function setOnUnauthorized(callback) {
  onUnauthorized = callback;
}

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch only throws when the request never got an answer (offline, server down)
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  // 204 No Content has no body to parse
  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401) onUnauthorized();
    throw new ApiError(data?.error || 'Something went wrong', res.status, data?.fields);
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
};
