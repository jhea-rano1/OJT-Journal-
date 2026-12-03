import { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { api } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loader from '../components/Loader';
import StatusBadge from '../components/StatusBadge';
import { useNotify } from '../components/Notification';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/format';

const emptyForm = {
  full_name: '',
  student_id: '',
  course: '',
  year_level: '',
  school_name: '',
  contact_number: '',
  email: '',
  required_hours: '500',
  required_journal_entries: '20',
  required_weekly_reports: '4',
  ojt_start_date: '',
  ojt_end_date: '',
};

export default function StudentProfile() {
  const notify = useNotify();
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const isStudent = user?.role === 'student';
  const completedLock = profile?.completion_status === 'completed';

  useEffect(() => {
    let active = true;
    api
      .get('/profile')
      .then((data) => {
        if (!active) return;
        setProfile(data);
        if (data) {
          setForm({
            full_name: data.full_name || '',
            student_id: data.student_id || '',
            course: data.course || '',
            year_level: data.year_level || '',
            school_name: data.school_name || '',
            contact_number: data.contact_number || '',
            email: data.email || '',
            required_hours: String(data.required_hours ?? 500),
            required_journal_entries: String(data.required_journal_entries ?? 20),
            required_weekly_reports: String(data.required_weekly_reports ?? 4),
            ojt_start_date: data.ojt_start_date || '',
            ojt_end_date: data.ojt_end_date || '',
          });
        } else {
          setEditing(true);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function startEditing() {
    setEditing(true);
    setError('');
  }

  function cancelEditing() {
    if (!profile) return;
    setForm({
      full_name: profile.full_name || '',
      student_id: profile.student_id || '',
      course: profile.course || '',
      year_level: profile.year_level || '',
      school_name: profile.school_name || '',
      contact_number: profile.contact_number || '',
      email: profile.email || '',
      required_hours: String(profile.required_hours ?? 500),
      required_journal_entries: String(profile.required_journal_entries ?? 20),
      required_weekly_reports: String(profile.required_weekly_reports ?? 4),
      ojt_start_date: profile.ojt_start_date || '',
      ojt_end_date: profile.ojt_end_date || '',
    });
    setLogoFile(null);
    setEditing(false);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);

    try {
      const payload = {
        ...form,
        school_logo: profile?.school_logo || null,
      };
      const saved = profile ? await api.put('/profile', payload) : await api.post('/profile', payload);

      let finalProfile = saved;
      if (logoFile) {
        const data = new FormData();
        data.append('logo', logoFile);
        const logoResult = await api.upload('/profile/logo', data);
        finalProfile = { ...saved, school_logo: logoResult.school_logo };
      }

      setProfile(finalProfile);
      setLogoFile(null);
      setEditing(false);
      refreshUser().catch(() => {});
      notify.success(profile ? 'Student profile updated successfully.' : 'Student profile created successfully.');
    } catch (err) {
      setError(err.message);
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader label="Loading student profile..." />;

  const initials = (profile?.full_name || 'Student')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  return (
    <div>
      <PageHeader
        title="Student Profile"
        subtitle="Manage your personal and contact details. Academic information and OJT requirements are verified by your OJT coordinator."
      >
        {profile && !editing && (
          <button type="button" className="btn btn-secondary" onClick={startEditing}>
            <Pencil size={15} strokeWidth={1.8} />
            Edit profile
          </button>
        )}
      </PageHeader>

      {error && <div className="alert alert-error">{error}</div>}

      {!editing && profile && (
        <section className="student-record">
          <header className="student-record-header">
            <div className="student-identity">
              <div className="student-avatar">{initials}</div>
              <div>
                <span className="section-kicker">Student record</span>
                <h2>{profile.full_name}</h2>
                <p>
                  {[profile.course, profile.year_level].filter(Boolean).join(' / ') || 'Course and year level not set'}
                </p>
              </div>
            </div>
            <div className="student-header-meta">
              <div>
                <span>Student ID</span>
                <strong>{profile.student_id}</strong>
              </div>
              <div>
                <span>OJT status</span>
                <StatusBadge status={profile.completion_status === 'completed' ? 'completed' : 'in progress'}>
                  {profile.completion_status === 'completed' ? 'Completed' : 'In progress'}
                </StatusBadge>
              </div>
            </div>
          </header>

          <div className="record-sections">
            <section className="record-section">
              <div className="record-section-heading">
                <span className="record-number">01</span>
                <h3>Personal Information</h3>
              </div>
              <dl className="detail-grid">
                <div><dt>Full name</dt><dd>{profile.full_name}</dd></div>
                <div><dt>Year level</dt><dd>{profile.year_level || 'Not set'}</dd></div>
              </dl>
            </section>

            <section className="record-section">
              <div className="record-section-heading">
                <span className="record-number">02</span>
                <h3>Academic Information</h3>
              </div>
              <dl className="detail-grid">
                <div><dt>Student ID</dt><dd>{profile.student_id}</dd></div>
                <div><dt>Course</dt><dd>{profile.course || 'Not set'}</dd></div>
                <div><dt>School</dt><dd>{profile.school_name || 'Not set'}</dd></div>
              </dl>
              {profile.school_logo && (
                <div className="school-logo">
                  <span>School logo</span>
                  <img src={profile.school_logo} alt="School logo" />
                </div>
              )}
            </section>

            <section className="record-section">
              <div className="record-section-heading">
                <span className="record-number">03</span>
                <h3>Contact Information</h3>
              </div>
              <dl className="detail-grid">
                <div><dt>Contact number</dt><dd>{profile.contact_number || 'Not set'}</dd></div>
                <div><dt>Email address</dt><dd>{profile.email || 'Not set'}</dd></div>
              </dl>
            </section>

            <section className="record-section">
              <div className="record-section-heading">
                <span className="record-number">04</span>
                <h3>OJT Requirements</h3>
              </div>
              <dl className="detail-grid">
                <div><dt>Required hours</dt><dd>{Number(profile.required_hours).toFixed(2)}</dd></div>
                <div><dt>Required journal entries</dt><dd>{profile.required_journal_entries}</dd></div>
                <div><dt>Required weekly reports</dt><dd>{profile.required_weekly_reports}</dd></div>
                <div><dt>OJT start date</dt><dd>{profile.ojt_start_date ? formatDate(profile.ojt_start_date) : 'Not set'}</dd></div>
                <div><dt>OJT end date</dt><dd>{profile.ojt_end_date ? formatDate(profile.ojt_end_date) : 'Not set'}</dd></div>
                <div><dt>Completion date</dt><dd>{profile.completion_date ? formatDate(profile.completion_date) : 'Not yet completed'}</dd></div>
              </dl>
            </section>
          </div>
        </section>
      )}

      {editing && (
        <form className="card" onSubmit={handleSubmit}>
          <div className="card-heading">
            <div>
              <h2>{profile ? 'Edit Student Profile' : 'Add Student Profile'}</h2>
              <p>Fields marked with an asterisk are required.</p>
            </div>
          </div>

          {isStudent && (
            <div className="alert alert-info">
              {completedLock
                ? 'Your OJT is already authorized. Only your contact number and email address can be updated.'
                : 'Your Student ID, course, year level, OJT dates, and completion requirements are managed by your OJT coordinator or administrator.'}
            </div>
          )}

          <div className="form-grid">
            <label className="field">
              <span>Full Name *</span>
              <input name="full_name" value={form.full_name} onChange={handleChange} disabled={isStudent && completedLock} required className="form-input" />
            </label>
            <label className="field">
              <span>Student ID *</span>
              <input name="student_id" value={form.student_id} onChange={handleChange} disabled={isStudent} required className="form-input" />
            </label>
            <label className="field">
              <span>Course</span>
              <input name="course" value={form.course} onChange={handleChange} placeholder="BS Information Technology" disabled={isStudent} className="form-input" />
            </label>
            <label className="field">
              <span>Year Level</span>
              <input name="year_level" value={form.year_level} onChange={handleChange} placeholder="4th Year" disabled={isStudent} className="form-input" />
            </label>
            <label className="field full">
              <span>School Name</span>
              <input name="school_name" value={form.school_name} onChange={handleChange} disabled={isStudent && completedLock} className="form-input" />
            </label>
            <label className="field">
              <span>Contact Number</span>
              <input name="contact_number" value={form.contact_number} onChange={handleChange} className="form-input" />
            </label>
            <label className="field">
              <span>Email Address *</span>
              <input type="email" name="email" value={form.email} onChange={handleChange} required className="form-input" />
            </label>
            <label className="field">
              <span>Required OJT Hours *</span>
              <input type="number" min="1" step="0.25" name="required_hours" value={form.required_hours} onChange={handleChange} disabled={isStudent} required className="form-input" />
            </label>
            <label className="field">
              <span>Required Journal Entries *</span>
              <input type="number" min="0" step="1" name="required_journal_entries" value={form.required_journal_entries} onChange={handleChange} disabled={isStudent} required className="form-input" />
            </label>
            <label className="field">
              <span>Required Weekly Reports *</span>
              <input type="number" min="0" step="1" name="required_weekly_reports" value={form.required_weekly_reports} onChange={handleChange} disabled={isStudent} required className="form-input" />
            </label>
            <label className="field">
              <span>OJT Start Date</span>
              <input type="date" name="ojt_start_date" value={form.ojt_start_date} onChange={handleChange} disabled={isStudent} className="form-input" />
            </label>
            <label className="field">
              <span>OJT End Date</span>
              <input type="date" name="ojt_end_date" value={form.ojt_end_date} onChange={handleChange} disabled={isStudent} className="form-input" />
            </label>
            <label className="field full">
              <span>School Logo (optional, JPG/PNG/WEBP, max 2 MB)</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => setLogoFile(event.target.files[0] || null)}
                disabled={isStudent && completedLock}
              />
            </label>
          </div>

          <div className="form-actions">
            {profile && (
              <button type="button" className="btn btn-secondary" onClick={cancelEditing} disabled={saving}>
                Cancel
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : profile ? 'Save Changes' : 'Create Profile'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
