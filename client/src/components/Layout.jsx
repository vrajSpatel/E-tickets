import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import Alert from './Alert.jsx';
import Loading from './Loading.jsx';
import { useAuth } from '../auth/AuthContext.jsx';

function navLinkClass({ isActive }) {
  return isActive ? 'font-medium text-accent-700' : 'text-stone-600 hover:text-stone-900';
}

// The header and page frame shared by every page. <Outlet /> is where the current page renders.
export default function Layout() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState('');

  async function handleLogout() {
    navigate('/');
    setLogoutError('');
    try {
      await logout();
    } catch (err) {
      setLogoutError(`You are still logged in. ${err.message}`);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <img src="/favicon.svg" alt="" className="h-6 w-6" />
            Event Ticketing
          </Link>

          {/* Hidden while the session check runs, so the links don't flicker */}
          {!loading && (
            <nav className="flex items-center gap-4 text-sm">
              {user ? (
                <>
                  <NavLink to="/organizer" className={navLinkClass}>
                    My events
                  </NavLink>
                  <button onClick={handleLogout} className="text-stone-600 hover:text-stone-900">
                    Log out
                  </button>
                </>
              ) : (
                <NavLink to="/login" className={navLinkClass}>
                  Organizer login
                </NavLink>
              )}
            </nav>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Alert>{logoutError}</Alert>
        {/* Shown while a lazy-loaded page (the check-in page) downloads */}
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
