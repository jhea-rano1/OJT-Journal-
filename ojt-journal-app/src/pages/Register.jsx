import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotify } from '../components/Notification';
import AuthShell from '../components/auth/AuthShell';

const courseOptions = [
  'BS Information Technology',
  'BS Computer Science',
  'BS Information Systems',
  'BS Computer Engineering',
  'BS Electronics Engineering',
  'BS Civil Engineering',
  'BS Mechanical Engineering',
  'BS Industrial Engineering',
  'BS Architecture',
  'BS Accountancy',
  'BS Business Administration',
  'BS Entrepreneurship',
  'BS Office Administration',
  'BS Hospitality Management',
  'BS Tourism Management',
  'BS Psychology',
  'BS Nursing',
  'Bachelor of Elementary Education',
  'Bachelor of Secondary Education',
  'BS Criminology',
  'BS Social Work',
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
    <AuthShell wide>
      <span className="panel-kicker">Student registration</span>
      <h2>Create your account</h2>
      <p className="auth-intro">
        Register to start documenting and managing your OJT experience.
      </p>
      <p className="auth-note">Public registration creates student accounts only.</p>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="auth-form-fields" onSubmit={handleSubmit}>
        <div className="auth-grid">
          <label className="field">
            <span>Full Name *</span>
            <input name="full_name" value={form.full_name} onChange={handleChange} required />
            {fieldErrors.full_name && <small className="field-error">{fieldErrors.full_name}</small>}
          </label>

          <label className="field">
            <span>Student ID *</span>
            <input
              name="student_id"
              value={form.student_id}
              onChange={handleChange}
              placeholder="2024-00123"
              required
            />
            {fieldErrors.student_id && <small className="field-error">{fieldErrors.student_id}</small>}
          </label>

          <label className="field full">
            <span>Email Address *</span>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="juan.delacruz@example.com"
              autoComplete="email"
              required
            />
            {fieldErrors.email && <small className="field-error">{fieldErrors.email}</small>}
          </label>

          <label className="field">
            <span>Course *</span>
            <select name="course" value={form.course} onChange={handleChange} required>
              <option value="">Select course</option>
              {courseOptions.map((course) => (
                <option value={course} key={course}>{course}</option>
              ))}
            </select>
            {fieldErrors.course && <small className="field-error">{fieldErrors.course}</small>}
          </label>

          <label className="field">
            <span>Year Level *</span>
            <select name="year_level" value={form.year_level} onChange={handleChange} required>
              <option value="">Select year level</option>
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
              <option value="5th Year">5th Year</option>
            </select>
            {fieldErrors.year_level && <small className="field-error">{fieldErrors.year_level}</small>}
          </label>

          <label className="field">
            <span>Password *</span>
            <span className="password-input">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="At least 8 characters"
                autoComplete="new-password"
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
            {fieldErrors.password && <small className="field-error">{fieldErrors.password}</small>}
          </label>

          <label className="field">
            <span>Confirm Password *</span>
            <span className="password-input">
              <input
                type={showPassword ? 'text' : 'password'}
                name="confirm_password"
                value={form.confirm_password}
                onChange={handleChange}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                required
              />
            </span>
            {fieldErrors.confirm_password && (
              <small className="field-error">{fieldErrors.confirm_password}</small>
            )}
          </label>
        </div>

        <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
          {busy ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}
