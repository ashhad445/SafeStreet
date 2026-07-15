import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import type { User } from '../types';

interface DashboardShellProps {
  role: User['role'];
  title: string;
  subtitle: string;
  accentColor: string;
  icon: string;
  children?: React.ReactNode;
}

export default function DashboardShell({
  role, title, subtitle, accentColor, icon, children,
}: DashboardShellProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
      {/* Top nav */}
      <nav style={{
        borderBottom: '1px solid var(--border-subtle)',
        background: 'rgba(13,19,33,0.9)',
        backdropFilter: 'blur(20px)',
        position: 'sticky', top: 0, zIndex: 100,
      }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(135deg, #6366f1, #22d3ee)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18,
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M12 22s-8-4.5-8-11.8A8 8 0 0 1 12 2a8 8 0 0 1 8 8.2c0 7.3-8 11.8-8 11.8z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
            </div>
            <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>SafeStreet</span>
            <span className={`badge badge-${role.toLowerCase().replace('_', '-')}`} style={{ marginLeft: 4 }}>
              {role.replace('_', ' ')}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span className="text-muted text-sm">{user?.name}</span>
            <button
              onClick={handleLogout}
              className="btn btn-outline"
              style={{ padding: '7px 16px', fontSize: '0.85rem' }}
            >
              Sign out
            </button>
          </div>
        </div>
      </nav>

      {/* Hero section */}
      <div style={{
        padding: '48px 0 40px',
        background: `radial-gradient(ellipse 70% 50% at 50% 0%, ${accentColor}18 0%, transparent 70%)`,
        borderBottom: '1px solid var(--border-subtle)',
      }}>
        <div className="container">
          <div style={{ fontSize: 48, marginBottom: 16 }}>{icon}</div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 8 }}>{title}</h1>
          <p className="text-muted">{subtitle}</p>
        </div>
      </div>

      {/* Content */}
      <div className="container" style={{ padding: '40px 24px' }}>
        {children ?? (
          <div className="glass-card animate-fade-in" style={{
            padding: 48, textAlign: 'center',
            border: `1px dashed ${accentColor}40`,
          }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>🚧</div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 8 }}>
              Coming in Phase 3+
            </h2>
            <p className="text-muted">
              The full dashboard UI is being built phase by phase.
              Auth &amp; routing are fully working — try signing in with different roles!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
