import { useEffect, useState } from 'react';
import { Building2, Link as LinkIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loader from '../components/Loader';
import { useNotify } from '../components/Notification';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  company_name: '',
  company_address: '',
  company_background: '',
  department: '',
  supervisor_name: '',
  supervisor_position: '',
  supervisor_department: '',
  supervisor_contact: '',
  supervisor_email: '',
};

export default function CompanyInfo() {
  const notify = useNotify();
  const { user } = useAuth();
  const canManage = ['admin', 'supervisor'].includes(user?.role);
  const [company, setCompany] = useState(null);
  const [supervisor, setSupervisor] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function loadData() {
    setLoading(true);
    return Promise.all([api.get('/company'), api.get('/supervisors')])
      .then(([companyData, supervisorData]) => {
        setCompany(companyData);
        setSupervisor(supervisorData);
        setForm({
          company_name: companyData?.company_name || '',
          company_address: companyData?.company_address || '',
          company_background: companyData?.company_background || '',
          department: companyData?.department || '',
          supervisor_name: supervisorData?.supervisor_name || companyData?.supervisor_name || '',
          supervisor_position: supervisorData?.position || companyData?.supervisor_position || '',
          supervisor_department: supervisorData?.department || companyData?.supervisor_department || '',
          supervisor_contact: supervisorData?.contact_number || companyData?.supervisor_contact || '',
          supervisor_email: supervisorData?.email || companyData?.supervisor_email || '',
        });
        setEditing(!companyData);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadData();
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
    setEditing(false);
    setError('');
    if (company) {
      setForm({
        company_name: company.company_name || '',
        company_address: company.company_address || '',
        company_background: company.company_background || '',
        department: company.department || '',
        supervisor_name: supervisor?.supervisor_name || '',
        supervisor_position: supervisor?.position || '',
        supervisor_department: supervisor?.department || '',
        supervisor_contact: supervisor?.contact_number || '',
        supervisor_email: supervisor?.email || '',
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (form.supervisor_email) {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(form.supervisor_email)) {
          throw new Error('Supervisor email address must be valid.');
        }
      }

      if (company) {
        await api.put('/company', form);
      } else {
        await api.post('/company', form);
      }

      await loadData();
      setEditing(false);
      notify.success(company ? 'Company information updated successfully.' : 'Company information saved successfully.');
    } catch (err) {
      setError(err.message);
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader label="Loading company information..." />;

  return (
    <div>
      <PageHeader
        title="Company Information"
        subtitle="Details about the company where the On-the-Job Training is being completed."
      >
        {canManage && company && !editing && (
          <button type="button" className="btn btn-primary" onClick={startEditing}>Edit Company</button>
        )}
      </PageHeader>

      {error && <div className="alert alert-error">{error}</div>}

      {!canManage && !editing && company && (
        <div className="alert alert-info">
          Your company and supervisor details are part of your official OJT record. Contact your OJT
          coordinator or administrator to request changes.
        </div>
      )}

      {!editing && company && (
        <div className="company-layout">
          <section className="card company-hero">
            <span className="company-emblem">
              <Building2 size={22} strokeWidth={1.7} />
            </span>
            <span className="eyebrow">Host Company</span>
            <h2>{company.company_name}</h2>
            <p>{company.company_address || 'Address not provided'}</p>
            <span className="badge">{company.department || 'Department not set'}</span>
          </section>

          <section className="card">
            <h2>Company Background</h2>
            <p className="multiline">{company.company_background || 'No company background provided yet.'}</p>
          </section>

          <section className="card">
            <div className="card-heading">
              <div>
                <h2>Assigned Supervisor</h2>
                <p>Supervisor information linked to this company profile.</p>
              </div>
              {canManage && (
                <Link to="/supervisor" className="text-link">
                  <LinkIcon size={13} strokeWidth={1.9} />
                  Manage supervisor
                </Link>
              )}
            </div>
            {supervisor ? (
              <dl className="detail-grid">
                <div><dt>Full Name</dt><dd>{supervisor.supervisor_name}</dd></div>
                <div><dt>Position</dt><dd>{supervisor.position || 'Not set'}</dd></div>
                <div><dt>Department</dt><dd>{supervisor.department || 'Not set'}</dd></div>
                <div><dt>Company</dt><dd>{supervisor.company_name || company.company_name}</dd></div>
                <div><dt>Contact Number</dt><dd>{supervisor.contact_number || 'Not set'}</dd></div>
                <div><dt>Email Address</dt><dd>{supervisor.email || 'Not set'}</dd></div>
              </dl>
            ) : (
              <p className="muted">No supervisor record yet. Add one in the Supervisor section.</p>
            )}
          </section>
        </div>
      )}

      {editing && (
        <form className="card" onSubmit={handleSubmit}>
          <div className="card-heading">
            <div>
              <h2>{company ? 'Edit Company Information' : 'Add Company Information'}</h2>
              <p>The supervisor fields also update the linked supervisor record.</p>
            </div>
          </div>

          <div className="form-grid">
            <label className="field full">
              <span>Company Name *</span>
              <input name="company_name" value={form.company_name} onChange={handleChange} required className="form-input" />
            </label>
            <label className="field full">
              <span>Company Address</span>
              <input name="company_address" value={form.company_address} onChange={handleChange} className="form-input" />
            </label>
            <label className="field full">
              <span>Company Background</span>
              <textarea name="company_background" rows="4" value={form.company_background} onChange={handleChange} className="form-input" />
            </label>
            <label className="field">
              <span>Department Assigned</span>
              <input name="department" value={form.department} onChange={handleChange} placeholder="Web Development" className="form-input" />
            </label>
            <label className="field">
              <span>Supervisor Department</span>
              <input name="supervisor_department" value={form.supervisor_department} onChange={handleChange} className="form-input" />
            </label>
            <label className="field">
              <span>Supervisor Name</span>
              <input name="supervisor_name" value={form.supervisor_name} onChange={handleChange} className="form-input" />
            </label>
            <label className="field">
              <span>Supervisor Position</span>
              <input name="supervisor_position" value={form.supervisor_position} onChange={handleChange} className="form-input" />
            </label>
            <label className="field">
              <span>Supervisor Contact Number</span>
              <input name="supervisor_contact" value={form.supervisor_contact} onChange={handleChange} className="form-input" />
            </label>
            <label className="field">
              <span>Supervisor Email Address</span>
              <input type="email" name="supervisor_email" value={form.supervisor_email} onChange={handleChange} className="form-input" />
            </label>
          </div>

          <div className="form-actions">
            {company && (
              <button type="button" className="btn btn-secondary" onClick={cancelEditing} disabled={saving}>
                Cancel
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : company ? 'Save Changes' : 'Save Company'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
