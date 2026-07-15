import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import type { User } from '../types';

interface ProtectedRouteProps {
  allowedRoles?: User['role'][];
}

/**
 * Redirects to /login if not authenticated.
 * Redirects to /unauthorized if authenticated but wrong role.
 */
export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, accessToken } = useAuthStore();

  if (!accessToken || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
