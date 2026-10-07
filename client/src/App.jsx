import { lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router';
import { AuthProvider } from './auth/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import EventPage from './pages/EventPage.jsx';
import OrderPage from './pages/OrderPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import MyEventsPage from './pages/organizer/MyEventsPage.jsx';
import NewEventPage from './pages/organizer/NewEventPage.jsx';
import EditEventPage from './pages/organizer/EditEventPage.jsx';
import EventDashboardPage from './pages/organizer/EventDashboardPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// The check-in page includes the camera scanner library, by far the biggest part of the app.
// lazy() puts it in a separate file that's only downloaded when someone opens that page.
// (The <Suspense> in Layout shows "Loading…" while it downloads.)
const CheckInPage = lazy(() => import('./pages/organizer/CheckInPage.jsx'));

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            {/* Public */}
            <Route index element={<HomePage />} />
            <Route path="events/:id" element={<EventPage />} />
            <Route path="orders/:id" element={<OrderPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />

            {/* Organizer only: ProtectedRoute redirects to /login when logged out */}
            <Route element={<ProtectedRoute />}>
              <Route path="organizer" element={<MyEventsPage />} />
              <Route path="organizer/events/new" element={<NewEventPage />} />
              <Route path="organizer/events/:id" element={<EventDashboardPage />} />
              <Route path="organizer/events/:id/edit" element={<EditEventPage />} />
              <Route path="organizer/events/:id/checkin" element={<CheckInPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
