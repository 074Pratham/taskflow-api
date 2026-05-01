import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../utils/AuthContext';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setErrors([]);
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed.');
      if (err.errors) setErrors(err.errors);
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
          <p className="hero-tagline">Join thousands organizing their work, one task at a time.</p>
        </div>
      </div>
      <div className="auth-form-side">
        <div className="auth-box">
          <h1>Create account</h1>
          <p className="subtitle">Get started for free</p>

          {error && (
            <div className="alert alert-error">
              ⚠ {error}
              {errors.length > 0 && (
                <ul style={{ marginTop: '0.4rem', paddingLeft: '1.2rem', fontSize: '0.82rem' }}>
                  {errors.map((e, i) => <li key={i}>{e.field}: {e.message}</li>)}
                </ul>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label>Full Name</label>
              <input
                type="text"
                placeholder="Jane Doe"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                autoFocus
              />
            </div>
            <div className="field">
              <label>Email</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Password</label>
              <input
                type="password"
                placeholder="Min 8 chars, uppercase + number"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              {loading ? 'Creating account…' : 'Create Account →'}
            </button>
          </form>

          <div className="auth-link">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
