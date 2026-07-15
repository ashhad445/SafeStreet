import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import RootRedirect from './components/RootRedirect';
import ErrorBoundary from './components/ErrorBoundary';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Dashboards
import CitizenDashboard from './pages/dashboard/CitizenDashboard';
import WorkerDashboard from './pages/dashboard/WorkerDashboard';
import SupervisorDashboard from './pages/dashboard/SupervisorDashboard';
import AdminDashboard from './pages/dashboard/AdminDashboard';

// Utility pages
import NotFoundPage from './pages/NotFoundPage';
import UnauthorizedPage from './pages/UnauthorizedPage';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
        {/* Root — smart redirect based on auth state */}
        <Route path="/" element={<RootRedirect />} />

        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Citizen routes */}
        <Route element={<ProtectedRoute allowedRoles={['CITIZEN']} />}>
          <Route path="/citizen/*" element={<CitizenDashboard />} />
        </Route>

        {/* Field Worker routes */}
        <Route element={<ProtectedRoute allowedRoles={['FIELD_WORKER']} />}>
          <Route path="/worker/*" element={<WorkerDashboard />} />
        </Route>

        {/* Supervisor routes */}
        <Route element={<ProtectedRoute allowedRoles={['SUPERVISOR']} />}>
          <Route path="/supervisor/*" element={<SupervisorDashboard />} />
        </Route>

        {/* Admin routes */}
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path="/admin/*" element={<AdminDashboard />} />
        </Route>

        {/* 404 catch-all */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
    </ErrorBoundary>
  );
}
