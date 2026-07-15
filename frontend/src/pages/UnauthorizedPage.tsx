import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';

const ROLE_REDIRECTS = {
  CITIZEN: '/citizen',
  FIELD_WORKER: '/worker',
  SUPERVISOR: '/supervisor',
  ADMIN: '/admin',
} as const;

export default function UnauthorizedPage() {
  const { user } = useAuthStore();
  const backPath = user ? ROLE_REDIRECTS[user.role] : '/login';

  return (
    <div className="auth-bg">
      <div className="text-center animate-scale-in">
        <div style={{ fontSize: 72, marginBottom: 16 }}>🚫</div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 8 }}>
          Access Denied
        </h1>
        <p className="text-muted" style={{ marginBottom: 32 }}>
          You don't have permission to view this page.
        </p>
        <Link to={backPath} className="btn btn-primary">Go to my dashboard</Link>
      </div>
    </div>
  );
}
