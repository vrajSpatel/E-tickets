import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import Loading from './Loading.jsx';

// Wraps organizer-only routes. Logged out? Go to /login, and remember where
// the user was heading so the login page can send them back there.
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Don't decide until we know: otherwise a logged-in user would be bounced
  // to /login for a split second on every page refresh.
  if (loading) return <Loading />;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
