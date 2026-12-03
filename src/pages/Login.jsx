import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, BookOpen, ClipboardList, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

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
    <div className="auth-page login-page">
      {/* ROR-style authentication shell */}
      <div className="auth-shell">
        <div className="shell-bg" />
        <div className="shell-content">
          {/* Left: Editorial Brand Section */}
          <div className="auth-brand-section">
            <div className="brand-content">
              <Link to="/login" className="brand-link" aria-label="OJT Journal Home">
                <span className="brand-mark">
                  <BookOpen size={32} strokeWidth={1.75} />
                </span>
                <span className="brand-text">
                  <strong>OJT JOURNAL</strong>
                  <small>Internship Management Portal</small>
                </span>
              </Link>

              <div className="brand-editorial">
                <h1 className="display-xl">Welcome back</h1>
                <p className="body-lg muted">
                  Sign in to access your OJT journal and monitor your internship progress.
                  Your daily records, weekly reports, and reflections — all in one place.
                </p>
              </div>

              <div className="brand-features">
                <div className="feature">
                  <BookOpen size={20} strokeWidth={1.75} />
                  <span>Daily journal entries</span>
                </div>
                <div className="feature">
                  <ClipboardList size={20} strokeWidth={1.75} />
                  <span>Weekly accomplishment reports</span>
                </div>
                <div className="feature">
                  <Sparkles size={20} strokeWidth={1.75} />
                  <span>Learning reflections</span>
                </div>
              </div>

              <footer className="brand-footer">
                <span>Academic Year 2026</span>
                <span>Student Portal</span>
              </footer>
            </div>
          </div>

          {/* Right: Form Section */}
          <main className="auth-form-section">
            <div className="form-container">
              <div className="form-header">
                <h2 className="heading-lg">Sign in</h2>
                <p className="muted">Enter your credentials to continue</p>
              </div>

              {registrationSuccess && (
                <div className="auth-message success">
                  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  <span>Account created successfully. Sign in with your new student account.</span>
                </div>
              )}

              {error && (
                <div className="auth-message error" role="alert">
                  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <div className="form-field">
                  <label htmlFor="identifier" className="form-label">
                    Email address or Student ID
                  </label>
                  <div className="form-input-wrapper">
                    <svg className="input-icon" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                    <input
                      id="identifier"
                      name="identifier"
                      type="text"
                      value={identifier}
                      onChange={(event) => setIdentifier(event.target.value)}
                      placeholder="juan.delacruz@example.com or 2024-00123"
                      autoComplete="username"
                      required
                      disabled={busy}
                      className="form-input"
                      aria-describedby="identifier-hint"
                    />
                  </div>
                  <span id="identifier-hint" className="form-hint">Use your registered email or student ID</span>
                </div>

                <div className="form-field">
                  <label htmlFor="password" className="form-label">
                    Password
                  </label>
                  <div className="form-input-wrapper">
                    <svg className="input-icon" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                      disabled={busy}
                      className="form-input"
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      disabled={busy}
                    >
                      {showPassword ? (
                        <EyeOff size={18} strokeWidth={1.75} />
                      ) : (
                        <Eye size={18} strokeWidth={1.75} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="form-options">
                  <label className="checkbox-field">
                    <input
                      type="checkbox"
                      name="remember"
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                      disabled={busy}
                    />
                    <span className="checkbox-custom" />
                    <span>Remember me for 30 days</span>
                  </label>
                  <Link to="/forgot-password" className="forgot-link">
                    Forgot password?
                  </Link>
                </div>

                <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
                  {busy ? (
                    <>
                      <span className="btn-spinner" aria-hidden="true" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign in
                      <ArrowRight size={16} strokeWidth={2} />
                    </>
                  )}
                </button>
              </form>

              <p className="auth-footer">
                Don&apos;t have an account? <Link to="/register">Create one</Link>
              </p>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}