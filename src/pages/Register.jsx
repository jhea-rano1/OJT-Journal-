import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, BookOpen, ClipboardList, Sparkles, Award, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotify } from '../components/Notification';

const courseOptions = [
  'BS Information Technology',
  'BS Computer Science',
  'BS Civil Engineering',
  'BS Mechanical Engineering',
  'BS Accountancy',
  'BS Business Administration',
  'BS Office Administration',
  'BS Hospitality Management',
];

const yearOptions = [
  { value: '1st Year', label: '1st Year' },
  { value: '2nd Year', label: '2nd Year' },
  { value: '3rd Year', label: '3rd Year' },
  { value: '4th Year', label: '4th Year' },
  { value: '5th Year', label: '5th Year' },
];

const emptyForm = {
  full_name: '',
  student_id: '',
  email: '',
  course: '',
  year_level: '',
  password: '',
  confirm_password: '',
};

function PasswordInput({ name, value, onChange, placeholder, required, disabled, showPassword, onToggleShow, error, hint, autoComplete }) {
  return (
    <div className="form-input-wrapper password-wrapper">
      <svg className="input-icon" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
      <input
        type={showPassword ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        disabled={disabled}
        className="form-input"
        id={name}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={onToggleShow}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        aria-pressed={showPassword}
        disabled={disabled}
      >
        {showPassword ? <EyeOff size={18} strokeWidth={1.75} /> : <Eye size={18} strokeWidth={1.75} />}
      </button>
    </div>
  );
}

export default function Register() {
  const { register } = useAuth();
  const notify = useNotify();
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
    setError('');
  }

  function validate() {
    const errors = {};
    if (!form.full_name.trim()) errors.full_name = 'Full name is required.';
    if (!form.student_id.trim()) errors.student_id = 'Student ID is required.';
    if (!form.email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!form.course.trim()) errors.course = 'Course is required.';
    if (!form.year_level) errors.year_level = 'Year level is required.';
    if (form.password.length < 8) errors.password = 'Password must be at least 8 characters.';
    if (form.password !== form.confirm_password) {
      errors.confirm_password = 'Password and confirm password do not match.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!validate()) return;

    setBusy(true);
    try {
      await register({
        full_name: form.full_name.trim(),
        student_id: form.student_id.trim(),
        email: form.email.trim(),
        course: form.course.trim(),
        year_level: form.year_level,
        password: form.password,
        confirm_password: form.confirm_password,
      });
      notify.success('Student account created successfully.');
      navigate('/login', {
        replace: true,
        state: { registered: true, identifier: form.email.trim() },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page register-page">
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
                <h1 className="display-xl">Create your account</h1>
                <p className="body-lg muted">
                  Register to start documenting and managing your OJT experience.
                  Track daily activities, submit weekly reports, and build your portfolio.
                </p>
              </div>

              <div className="brand-features">
                <div className="feature">
                  <ClipboardList size={20} strokeWidth={1.75} />
                  <span>Structured daily journaling</span>
                </div>
                <div className="feature">
                  <Sparkles size={20} strokeWidth={1.75} />
                  <span>Guided weekly reflections</span>
                </div>
                <div className="feature">
                  <Award size={20} strokeWidth={1.75} />
                  <span>OJT completion tracking</span>
                </div>
              </div>

              <p className="auth-note">Public registration creates student accounts only.</p>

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
                <h2 className="heading-lg">Registration</h2>
                <p className="muted">Fill in your details to create an account</p>
              </div>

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
                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="full_name" className="form-label">
                      Full Name <span className="required-mark" aria-hidden="true">*</span>
                    </label>
                    <div className="form-input-wrapper">
                      <svg className="input-icon" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      <input
                        id="full_name"
                        name="full_name"
                        value={form.full_name}
                        onChange={handleChange}
                        placeholder="Juan Dela Cruz"
                        autoComplete="name"
                        required
                        disabled={busy}
                        className="form-input"
                        aria-invalid={!!fieldErrors.full_name}
                      />
                    </div>
                    {fieldErrors.full_name && <span className="field-error">{fieldErrors.full_name}</span>}
                  </div>

                  <div className="form-field">
                    <label htmlFor="student_id" className="form-label">
                      Student ID <span className="required-mark" aria-hidden="true">*</span>
                    </label>
                    <div className="form-input-wrapper">
                      <svg className="input-icon" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                        <rect x="2" y="5" width="20" height="14" rx="2" />
                        <path d="M6 17h12" />
                        <path d="M12 11v6" />
                      </svg>
                      <input
                        id="student_id"
                        name="student_id"
                        value={form.student_id}
                        onChange={handleChange}
                        placeholder="2024-00123"
                        required
                        disabled={busy}
                        className="form-input"
                        aria-invalid={!!fieldErrors.student_id}
                      />
                    </div>
                    {fieldErrors.student_id && <span className="field-error">{fieldErrors.student_id}</span>}
                    <span className="form-hint">Format: 2024-00123</span>
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="email" className="form-label">
                    Email Address <span className="required-mark" aria-hidden="true">*</span>
                  </label>
                  <div className="form-input-wrapper">
                    <svg className="input-icon" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                    <input
                      id="email"
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="juan.delacruz@example.com"
                      autoComplete="email"
                      required
                      disabled={busy}
                      className="form-input"
                      aria-invalid={!!fieldErrors.email}
                    />
                  </div>
                  {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
                  <span className="form-hint">Used for login and notifications</span>
                </div>

                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="course" className="form-label">
                      Course <span className="required-mark" aria-hidden="true">*</span>
                    </label>
                    <div className="form-select-wrapper">
                      <svg className="select-icon" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                        <path d="M22 10v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h4" />
                        <path d="M6 14h12" />
                        <path d="M14 4v6" />
                        <path d="M18 4v10" />
                      </svg>
                      <select
                        id="course"
                        name="course"
                        value={form.course}
                        onChange={handleChange}
                        required
                        disabled={busy}
                        className="form-select"
                        aria-invalid={!!fieldErrors.course}
                      >
                        <option value="">Select your course</option>
                        {courseOptions.map((course) => (
                          <option value={course} key={course}>{course}</option>
                        ))}
                      </select>
                    </div>
                    {fieldErrors.course && <span className="field-error">{fieldErrors.course}</span>}
                  </div>

                  <div className="form-field">
                    <label htmlFor="year_level" className="form-label">
                      Year Level <span className="required-mark" aria-hidden="true">*</span>
                    </label>
                    <div className="form-select-wrapper">
                      <svg className="select-icon" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                      <select
                        id="year_level"
                        name="year_level"
                        value={form.year_level}
                        onChange={handleChange}
                        required
                        disabled={busy}
                        className="form-select"
                        aria-invalid={!!fieldErrors.year_level}
                      >
                        <option value="">Select year level</option>
                        {yearOptions.map((opt) => (
                          <option value={opt.value} key={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                    {fieldErrors.year_level && <span className="field-error">{fieldErrors.year_level}</span>}
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="password" className="form-label">
                    Password <span className="required-mark" aria-hidden="true">*</span>
                  </label>
                  <PasswordInput
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="At least 8 characters"
                    required
                    disabled={busy}
                    showPassword={showPassword}
                    onToggleShow={() => setShowPassword((current) => !current)}
                    error={fieldErrors.password}
                    autoComplete="new-password"
                  />
                  {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
                  <div className="password-strength" aria-hidden="true">
                    <span className="strength-bar" style={{ '--strength': form.password.length >= 8 ? '100%' : `${Math.min(form.password.length / 8 * 100, 100)}%` }} />
                  </div>
                  <span className="form-hint">At least 8 characters</span>
                </div>

                <div className="form-field">
                  <label htmlFor="confirm_password" className="form-label">
                    Confirm Password <span className="required-mark" aria-hidden="true">*</span>
                  </label>
                  <PasswordInput
                    name="confirm_password"
                    value={form.confirm_password}
                    onChange={handleChange}
                    placeholder="Re-enter your password"
                    required
                    disabled={busy}
                    showPassword={showPassword}
                    onToggleShow={() => setShowPassword((current) => !current)}
                    error={fieldErrors.confirm_password}
                    autoComplete="new-password"
                  />
                  {fieldErrors.confirm_password && <span className="field-error">{fieldErrors.confirm_password}</span>}
                </div>

                <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
                  {busy ? (
                    <>
                      <span className="btn-spinner" aria-hidden="true" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      Create account
                      <ArrowRight size={16} strokeWidth={2} />
                    </>
                  )}
                </button>
              </form>

              <p className="auth-footer">
                Already have an account? <Link to="/login">Sign in</Link>
              </p>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}