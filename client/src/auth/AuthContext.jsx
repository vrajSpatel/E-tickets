import { createContext, useContext, useEffect, useState } from 'react';
import { api, setOnUnauthorized } from '../api.js';

// Holds "who is logged in" for the whole app, so any component can call useAuth().
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true until we've asked the server whether the cookie holds a valid login
  const [loading, setLoading] = useState(true);

  // An expired session logs the user out here too, and ProtectedRoute then shows the login page.
  useEffect(() => setOnUnauthorized(() => setUser(null)), []);

  // On page load, restore the session from the httpOnly cookie.
  // JavaScript can't read that cookie, so we have to ask the server.
  useEffect(() => {
    api
      .get('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const data = await api.post('/auth/login', { email, password });
    setUser(data.user);
  }

  async function register(name, email, password) {
    const data = await api.post('/auth/register', { name, email, password });
    setUser(data.user);
  }

  async function logout() {
    await api.post('/auth/logout');
    setUser(null);
  }

  return (
    <AuthContext value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
