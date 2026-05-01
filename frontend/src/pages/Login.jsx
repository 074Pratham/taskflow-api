import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../utils/AuthContext';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="hero-grid" />
        <div className="hero-dots">
          {Array.from({ length: 16 }).map((_, i) => <span key={i} />)}
        </div>
        <div className="hero-content">
          <div className="hero-brand">Task<br />Flow.</div>
          <p className="hero-tagline">Your tasks, organized. Your work, delivered.</p>
        </div>
      </div>
      <div className="auth-form-side">
        <div className="auth-box">
          <h1>Welcome back</h1>
          <p className="subtitle">Sign in to your account</p>

          {error && <div className="alert alert-error">⚠ {error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label>Email</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                autoFocus
              />
            </div>
            <div className="field">
              <label>Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign In →'}
            </button>
          </form>

          <div className="auth-link">
            Don't have an account? <Link to="/register">Create one</Link>
          </div>

          <div style={{ marginTop: '2rem', padding: '1rem', background: 'var(--paper-2)', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            <strong>Demo credentials</strong><br />
            Admin: admin@taskflow.dev / Admin123<br />
            User: user@taskflow.dev / User1234
          </div>
        </div>
      </div>
    </div>
  );
}
