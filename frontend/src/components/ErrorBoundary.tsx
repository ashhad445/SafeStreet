import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'var(--bg-dark)', color: 'var(--text-primary)', padding: 20
        }}>
          <div className="glass-card animate-scale-in" style={{ padding: 40, maxWidth: 500, width: '100%', textAlign: 'center' }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>🚨</div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 12 }}>Something went wrong</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
              An unexpected error occurred. Please try refreshing the page or contact support if the issue persists.
            </p>
            {this.state.error && (
              <pre style={{
                background: 'rgba(0,0,0,0.3)', padding: 12, borderRadius: 8,
                fontSize: '0.75rem', color: 'var(--error)', overflowX: 'auto',
                textAlign: 'left', marginBottom: 24
              }}>
                {this.state.error.message}
              </pre>
            )}
            <button 
              className="btn btn-primary btn-full"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
