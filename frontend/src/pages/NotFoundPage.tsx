import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="auth-bg">
      <div className="text-center animate-scale-in">
        <div style={{ fontSize: 80, marginBottom: 16 }}>🗺️</div>
        <h1 style={{ fontSize: '4rem', fontWeight: 800, marginBottom: 8 }} className="gradient-text">
          404
        </h1>
        <p style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 8 }}>Page not found</p>
        <p className="text-muted" style={{ marginBottom: 32 }}>
          This route doesn't exist on the map.
        </p>
        <Link to="/login" className="btn btn-primary">Back to home</Link>
      </div>
    </div>
  );
}
