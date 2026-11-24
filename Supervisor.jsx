import { useEffect, useState } from 'react';
import { api } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loader from '../components/Loader';
import { useNotify } from '../components/Notification';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  supervisor_name: '',
  position: '',
  department: '',
  company_name: '',
  contact_number: '',
  email: '',
};

export default function Supervisor() {
  const notify = useNotify();
  const { user } = useAuth();
  const canManage = ['admin', 'supervisor'].includes(user?.role);
  const [supervisor, setSupervisor] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/supervisors'), api.get('/company')])
      .then(([supervisorData, companyData]) => {
        if (!active) return;
        setSupervisor(supervisorData);
        const initial = {
          supervisor_name: supervisorData?.supervisor_name || '',
          position: supervisorData?.position || '',
          department: supervisorData?.department || companyData?.department || '',
          company_name: supervisorData?.company_name || companyData?.company_name || '',
          contact_number: supervisorData?.contact_number || '',
          email: supervisorData?.email || '',
        };
        setForm(initial);
        setEditing(!supervisorData);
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
    if (supervisor) {
      setForm({
        supervisor_name: supervisor.supervisor_name || '',
        position: supervisor.position || '',
        department: supervisor.department || '',
        company_name: supervisor.company_name || '',
        contact_number: supervisor.contact_number || '',
        email: supervisor.email || '',
      });
    }
    setEditing(false);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const saved = supervisor
        ? await api.put('/supervisors', form)
        : await api.post('/supervisors', form);
      setSupervisor(saved);
      setEditing(false);
      notify.success(supervisor ? 'Supervisor information updated successfully.' : 'Supervisor information saved successfully.');
    } catch (err) {
      setError(err.message);
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader label="Loading supervisor information..." />;

  return (
    <div>
      <PageHeader
        title="Supervisor / Boss Information"
        subtitle="The immediate supervisor or OJT coordinator who reviews the training and signs the certificate."
      >
        {canManage && supervisor && !editing && (
          <button type="button" className="btn btn-primary" onClick={startEditing}>Edit Supervisor</button>
        )}
      </PageHeader>

      {error && <div className="alert alert-error">{error}</div>}

      {!canManage && !editing && supervisor && (
        <div className="alert alert-info">
          Supervisor details are part of your official OJT record. Contact your OJT coordinator or
          administrator to request changes.
        </div>
      )}

      {!editing && supervisor && (
        <div className="profile-layout">
          <section className="card profile-card">
            <div className="avatar supervisor-avatar">
              {supervisor.supervisor_name
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((word) => word[0])
                .join('')
                .toUpperCase()}
            </div>
            <h2>{supervisor.supervisor_name}</h2>
            <p>{supervisor.position || 'Position not set'}</p>
            <span className="badge">{supervisor.department || 'Department not set'}</span>
            <div className="profile-meta">
              <div><span>Company</span><strong>{supervisor.company_name || 'Not set'}</strong></div>
              <div><span>Email</span><strong>{supervisor.email || 'Not set'}</strong></div>
            </div>
          </section>

          <section className="card">
            <div className="card-heading">
              <div>
                <h2>Supervisor Details</h2>
                <p>This information appears on the generated OJT completion certificate.</p>
              </div>
            </div>
            <dl className="detail-grid">
              <div><dt>Full Name</dt><dd>{supervisor.supervisor_name}</dd></div>
              <div><dt>Position / Job Title</dt><dd>{supervisor.position || 'Not set'}</dd></div>
              <div><dt>Department</dt><dd>{supervisor.department || 'Not set'}</dd></div>
              <div><dt>Company Name</dt><dd>{supervisor.company_name || 'Not set'}</dd></div>
              <div><dt>Contact Number</dt><dd>{supervisor.contact_number || 'Not set'}</dd></div>
              <div><dt>Email Address</dt><dd>{supervisor.email || 'Not set'}</dd></div>
            </dl>
          </section>
        </div>
      )}

      {editing && (
        <form className="card" onSubmit={handleSubmit}>
          <div className="card-heading">
            <div>
              <h2>{supervisor ? 'Edit Supervisor Information' : 'Add Supervisor Information'}</h2>
              <p>Fields marked with an asterisk are required.</p>
            </div>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Supervisor Full Name *</span>
              <input name="supervisor_name" value={form.supervisor_name} onChange={handleChange} required />
            </label>
            <label className="field">
              <span>Position / Job Title</span>
              <input name="position" value={form.position} onChange={handleChange} />
            </label>
            <label className="field">
              <span>Department</span>
              <input name="department" value={form.department} onChange={handleChange} />
            </label>
            <label className="field">
              <span>Company Name</span>
              <input name="company_name" value={form.company_name} onChange={handleChange} />
            </label>
            <label className="field">
              <span>Contact Number</span>
              <input name="contact_number" value={form.contact_number} onChange={handleChange} />
            </label>
            <label className="field">
              <span>Email Address</span>
              <input type="email" name="email" value={form.email} onChange={handleChange} />
            </label>
          </div>

          <div className="form-actions">
            {supervisor && (
              <button type="button" className="btn btn-secondary" onClick={cancelEditing} disabled={saving}>
                Cancel
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : supervisor ? 'Save Changes' : 'Save Supervisor'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}