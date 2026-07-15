import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';
import type { User } from '../../types';

type Role = User['role'];

const ROLE_OPTIONS: { value: Role; label: string; icon: string }[] = [
  { value: 'CITIZEN', label: 'Citizen', icon: '🏙️' },
  { value: 'FIELD_WORKER', label: 'Field Worker', icon: '🔧' },
  { value: 'SUPERVISOR', label: 'Supervisor', icon: '📋' },
  { value: 'ADMIN', label: 'Admin', icon: '⚙️' },
];

const ROLE_REDIRECTS: Record<Role, string> = {
  CITIZEN: '/citizen',
  FIELD_WORKER: '/worker',
  SUPERVISOR: '/supervisor',
  ADMIN: '/admin',
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, isLoading, error, clearError, user } = useAuthStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('CITIZEN');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user) navigate(ROLE_REDIRECTS[user.role], { replace: true });
  }, [user, navigate]);

  useEffect(() => { clearError(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register({ name, email, password, role });
    } catch {
      // error shown via store
    }
  };

  return (
    <div className="auth-bg">
      <div className="animate-scale-in" style={{ width: '100%', maxWidth: 480 }}>

        {/* Logo */}
        <div className="text-center" style={{ marginBottom: 32 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 56, height: 56, borderRadius: 16,
            background: 'linear-gradient(135deg, #6366f1, #22d3ee)',
            boxShadow: '0 8px 32px rgba(99,102,241,0.4)',
            marginBottom: 16, animation: 'float 3s ease-in-out infinite',
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <path d="M12 22s-8-4.5-8-11.8A8 8 0 0 1 12 2a8 8 0 0 1 8 8.2c0 7.3-8 11.8-8 11.8z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: 6 }}>
            Create your account
          </h1>
          <p className="text-muted" style={{ fontSize: '0.95rem' }}>
            Join SafeStreet and make your city better
          </p>
        </div>

        {/* Card */}
        <div className="glass-card" style={{ padding: 36 }}>
          {error && (
            <div className="alert alert-error animate-fade-in" style={{ marginBottom: 20 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Role selector */}
            <div className="form-group">
              <label className="form-label">I am a</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                {ROLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    id={`role-${opt.value.toLowerCase()}`}
                    onClick={() => setRole(opt.value)}
                    style={{
                      padding: '10px 6px',
                      borderRadius: 'var(--radius-sm)',
                      border: `1px solid ${role === opt.value ? 'var(--accent)' : 'var(--border-subtle)'}`,
                      background: role === opt.value ? 'var(--accent-soft)' : 'rgba(255,255,255,0.02)',
                      color: role === opt.value ? 'var(--accent)' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      transition: 'var(--transition)',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      boxShadow: role === opt.value ? '0 0 0 1px var(--accent)' : 'none',
                    }}
                  >
                    <span style={{ fontSize: '1.2rem' }}>{opt.icon}</span>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Full name</label>
              <input
                id="register-name"
                type="text"
                className="form-input"
                placeholder="Jane Smith"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email address</label>
              <input
                id="register-email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Min. 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  style={{ paddingRight: 48 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', color: 'var(--text-muted)', padding: 4,
                    cursor: 'pointer',
                  }}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/>
                      <line x1="1" y1="1" x2="23" y2="23"/>
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  )}
                </button>
              </div>
              {/* Strength hint */}
              {password.length > 0 && (
                <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                  {[1,2,3,4].map((i) => (
                    <div key={i} style={{
                      flex: 1, height: 3, borderRadius: 2,
                      background: password.length >= i * 2
                        ? (password.length >= 8 ? 'var(--success)' : 'var(--warning)')
                        : 'var(--border-subtle)',
                      transition: 'var(--transition)',
                    }}/>
                  ))}
                </div>
              )}
            </div>

            <button
              id="register-submit"
              type="submit"
              className="btn btn-primary btn-full"
              disabled={isLoading}
              style={{ marginTop: 4, padding: '14px 24px', fontSize: '1rem' }}
            >
              {isLoading ? (
                <><div className="spinner" /> Creating account...</>
              ) : (
                'Create account'
              )}
            </button>
          </form>

          <div className="divider" style={{ margin: '24px 0' }}>or</div>

          <p className="text-center text-sm text-muted">
            Already have an account?{' '}
            <Link to="/login" style={{ fontWeight: 600 }}>Sign in</Link>
          </p>
        </div>

        <p className="text-center text-muted" style={{ marginTop: 20, fontSize: '0.78rem' }}>
          Al Rashid Municipality · Secure Portal
        </p>
      </div>
    </div>
  );
}
