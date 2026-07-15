import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';

const ROLE_REDIRECTS = {
  CITIZEN: '/citizen',
  FIELD_WORKER: '/worker',
  SUPERVISOR: '/supervisor',
  ADMIN: '/admin',
} as const;

/** Redirects logged-in users to their role's dashboard, otherwise to /login */
export default function RootRedirect() {
  const { user, accessToken } = useAuthStore();
  if (accessToken && user) {
    return <Navigate to={ROLE_REDIRECTS[user.role]} replace />;
  }
  return <Navigate to="/login" replace />;
}
