import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { RequireLogin, RequireVisitor } from './components/layout/RouteGuards';
import { PageLoader } from './components/ui/Feedback';
import { useRestoredSession } from './hooks/useSession';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { OAuthCallbackPage } from './pages/auth/OAuthCallbackPage';
import { RegisterPage } from './pages/auth/RegisterPage';

// Each page is downloaded when it is first opened, which keeps the first load small.
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const EventsPage = lazy(() => import('./pages/EventsPage'));
const NewEventPage = lazy(() => import('./pages/NewEventPage'));
const EventLayout = lazy(() => import('./pages/event/EventLayout'));
const OverviewPage = lazy(() => import('./pages/event/OverviewPage'));
const SchedulePage = lazy(() => import('./pages/event/SchedulePage'));
const EventVendorsPage = lazy(() => import('./pages/event/EventVendorsPage'));
const BudgetPage = lazy(() => import('./pages/event/BudgetPage'));
const GuestsPage = lazy(() => import('./pages/event/GuestsPage'));
const InvitationsPage = lazy(() => import('./pages/event/InvitationsPage'));
const SeatingPage = lazy(() => import('./pages/event/SeatingPage'));
const TasksPage = lazy(() => import('./pages/event/TasksPage'));
const DayOfPage = lazy(() => import('./pages/event/DayOfPage'));
const ReportsPage = lazy(() => import('./pages/event/ReportsPage'));
const SettingsPage = lazy(() => import('./pages/event/SettingsPage'));
const VendorsPage = lazy(() => import('./pages/VendorsPage'));
const VendorDetailsPage = lazy(() => import('./pages/VendorDetailsPage'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const MessagesPage = lazy(() => import('./pages/MessagesPage'));
const MyTasksPage = lazy(() => import('./pages/MyTasksPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const VendorProfilePage = lazy(() => import('./pages/vendor/VendorProfilePage'));
const VendorBookingsPage = lazy(() => import('./pages/vendor/VendorBookingsPage'));
const AvailabilityPage = lazy(() => import('./pages/vendor/AvailabilityPage'));
const VendorReviewsPage = lazy(() => import('./pages/vendor/VendorReviewsPage'));
const AdminVendorsPage = lazy(() => import('./pages/admin/AdminVendorsPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AuditLogPage = lazy(() => import('./pages/admin/AuditLogPage'));
const TemplatesPage = lazy(() => import('./pages/admin/TemplatesPage'));
const SystemSettingsPage = lazy(() => import('./pages/admin/SystemSettingsPage'));
const SharedEventPage = lazy(() => import('./pages/public/SharedEventPage'));
const InvitationPage = lazy(() => import('./pages/public/InvitationPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const eventRoutes = (
  <Route path="events/:eventId" element={<EventLayout />}>
    <Route index element={<OverviewPage />} />
    <Route path="schedule" element={<SchedulePage />} />
    <Route path="vendors" element={<EventVendorsPage />} />
    <Route path="budget" element={<BudgetPage />} />
    <Route path="guests" element={<GuestsPage />} />
    <Route path="invitations" element={<InvitationsPage />} />
    <Route path="seating" element={<SeatingPage />} />
    <Route path="tasks" element={<TasksPage />} />
    <Route path="day-of" element={<DayOfPage />} />
    <Route path="reports" element={<ReportsPage />} />
    <Route path="settings" element={<SettingsPage />} />
  </Route>
);

const vendorRoutes = (
  <Route path="vendor" element={<RequireLogin roles={['VENDOR']} />}>
    <Route path="profile" element={<VendorProfilePage />} />
    <Route path="bookings" element={<VendorBookingsPage />} />
    <Route path="availability" element={<AvailabilityPage />} />
    <Route path="reviews" element={<VendorReviewsPage />} />
  </Route>
);

const adminRoutes = (
  <Route path="admin" element={<RequireLogin roles={['SUPER_ADMIN']} />}>
    <Route path="vendors" element={<AdminVendorsPage />} />
    <Route path="users" element={<AdminUsersPage />} />
    <Route path="audit-logs" element={<AuditLogPage />} />
    <Route path="templates" element={<TemplatesPage />} />
    <Route path="settings" element={<SystemSettingsPage />} />
  </Route>
);

const memberRoutes = (
  <Route element={<RequireLogin />}>
    <Route element={<AppLayout />}>
      <Route path="dashboard" element={<DashboardPage />} />
      <Route path="bookings/:bookingId" element={<BookingPage />} />
      <Route path="messages/:conversationId?" element={<MessagesPage />} />
      <Route path="my-tasks" element={<MyTasksPage />} />
      <Route path="notifications" element={<NotificationsPage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="vendors" element={<VendorsPage />} />
      <Route path="vendors/:vendorId" element={<VendorDetailsPage />} />
      <Route element={<RequireLogin roles={['PLANNER', 'SUPER_ADMIN']} />}>
        <Route path="events" element={<EventsPage />} />
        <Route path="events/new" element={<NewEventPage />} />
        {eventRoutes}
      </Route>
      {vendorRoutes}
      {adminRoutes}
    </Route>
  </Route>
);

const publicRoutes = (
  <>
    <Route element={<RequireVisitor />}>
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route path="forgot-password" element={<ForgotPasswordPage />} />
    </Route>
    <Route path="oauth/callback" element={<OAuthCallbackPage />} />
    <Route path="share/:shareCode" element={<SharedEventPage />} />
    <Route path="invitation/:invitationToken" element={<InvitationPage />} />
  </>
);

export const App = () => {
  useRestoredSession();
  return (
    <Suspense fallback={<PageLoader label="Opening EventCraft" />}>
      <Routes>
        <Route index element={<Navigate to="/dashboard" replace />} />
        {publicRoutes}
        {memberRoutes}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
};
