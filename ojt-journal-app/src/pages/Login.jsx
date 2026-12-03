import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/auth/AuthShell';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState(location.state?.identifier || '');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const registrationSuccess = Boolean(location.state?.registered);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      await login(identifier.trim(), password, remember);
      const requestedPath = location.state?.from;
      const destination =
        requestedPath && !['/login', '/register'].includes(requestedPath)
          ? requestedPath
          : '/';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <span className="panel-kicker">Student sign in</span>
      <h2>Welcome back</h2>
      <p className="auth-intro">
        Sign in to access your OJT journal and monitor your internship progress.
      </p>

      {registrationSuccess && (
        <div className="auth-success">
          Account created successfully. Sign in with your new student account.
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <form className="auth-form-fields" onSubmit={handleSubmit}>
        <label className="field">
          <span>Email address or Student ID</span>
          <input
            name="identifier"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="juan.delacruz@example.com or 2024-00123"
            autoComplete="username"
            required
          />
        </label>

        <label className="field">
          <span>Password</span>
          <span className="password-input">
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        </label>

        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          <span>Remember me for 30 days</span>
        </label>

        <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="auth-switch">
        Don&apos;t have an account? <Link to="/register">Create one</Link>
      </p>
    </AuthShell>
  );
}
