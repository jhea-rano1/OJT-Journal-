import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Download, Printer, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loader, { EmptyState } from '../components/Loader';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { useNotify } from '../components/Notification';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatHours, todayISO } from '../utils/format';

function checkItemClass(met) {
  return met ? 'requirement met' : 'requirement';
}

export default function Certificate() {
  const notify = useNotify();
  const { user } = useAuth();
  const canAuthorize = ['admin', 'supervisor'].includes(user?.role);
  const canRevoke = user?.role === 'admin';
  const [status, setStatus] = useState(null);
  const [profile, setProfile] = useState(null);
  const [company, setCompany] = useState(null);
  const [supervisor, setSupervisor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ authorized_by: '', completion_date: todayISO() });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [previewKey, setPreviewKey] = useState(Date.now());

  function loadData() {
    setLoading(true);
    setError('');
    return Promise.all([
      api.get('/completion'),
      api.get('/profile'),
      api.get('/company'),
      api.get('/supervisors'),
    ])
      .then(([statusData, profileData, companyData, supervisorData]) => {
        setStatus(statusData);
        setProfile(profileData);
        setCompany(companyData);
        setSupervisor(supervisorData);
        setForm((current) => ({
          authorized_by: current.authorized_by || supervisorData?.supervisor_name || '',
          completion_date: current.completion_date || profileData?.ojt_end_date || todayISO(),
        }));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleAuthorize(event) {
    event.preventDefault();
    setFormError('');
    if (!form.authorized_by.trim()) {
      setFormError('Enter the name of the person authorizing the OJT completion.');
      return;
    }
    setSaving(true);
    try {
      const updated = await api.put('/completion', form);
      setStatus(updated);
      setPreviewKey(Date.now());
      notify.success('OJT completion authorized. The certificate is now available.');
    } catch (err) {
      setFormError(err.message);
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRevoke() {
    setRevoking(true);
    try {
      const updated = await api.delete('/completion');
      setStatus(updated);
      notify.success('OJT completion authorization was revoked.');
      setRevokeOpen(false);
    } catch (err) {
      notify.error(err.message);
    } finally {
      setRevoking(false);
    }
  }

  if (loading) return <Loader label="Checking OJT completion requirements..." />;

  if (error) {
    return (
      <div>
        <PageHeader title="OJT Completion Certificate" subtitle="Verify requirements, authorize completion, and generate the certificate." />
        <div className="card">
          <EmptyState title="Certificate unavailable" message={error} />
          <div className="center-actions">
            <Link to="/profile" className="btn btn-primary">Set Up Student Profile</Link>
          </div>
        </div>
      </div>
    );
  }

  const authorized = status.completionStatus === 'completed';
  const previewUrl = `/api/certificate?preview=${previewKey}#view=FitH&navpanes=0`;

  return (
    <div>
      <PageHeader
        title="OJT Completion Certificate"
        subtitle="Requirements are verified from your records. Your OJT coordinator or supervisor must authorize completion before the certificate unlocks."
      />

      <div className="certificate-layout">
        <section className="card">
          <div className="card-heading">
            <div>
              <h2>Completion Requirements</h2>
              <p>All three requirements must be satisfied before authorization.</p>
            </div>
            <StatusBadge status={authorized ? 'approved' : 'pending'}>
              {authorized ? 'Authorized' : 'Not yet authorized'}
            </StatusBadge>
          </div>

          <ul className="requirements-list">
            <li className={checkItemClass(status.hoursMet)}>
              <span className="requirement-check">{status.hoursMet && <Check size={13} strokeWidth={2.2} />}</span>
              <div>
                <strong>Training hours completed</strong>
                <span>{formatHours(status.completedHours)} of {formatHours(status.requiredHours)} hours</span>
              </div>
            </li>
            <li className={checkItemClass(status.journalsMet)}>
              <span className="requirement-check">{status.journalsMet && <Check size={13} strokeWidth={2.2} />}</span>
              <div>
                <strong>Journal entries submitted</strong>
                <span>{status.journalEntries} of {status.requiredJournals} entries</span>
              </div>
            </li>
            <li className={checkItemClass(status.weeklyReportsMet)}>
              <span className="requirement-check">{status.weeklyReportsMet && <Check size={13} strokeWidth={2.2} />}</span>
              <div>
                <strong>Weekly reports submitted</strong>
                <span>{status.weeklyReports} of {status.requiredWeeklyReports} reports</span>
              </div>
            </li>
          </ul>

          {!status.allMet && (
            <div className="alert alert-info">
              Complete the missing requirements first. Update your records in
              {' '}<Link to="/attendance" className="text-link">Attendance</Link>,
              {' '}<Link to="/journal" className="text-link">Daily Journal</Link>, and
              {' '}<Link to="/weekly" className="text-link">Weekly Accomplishment</Link>.
            </div>
          )}

          {status.allMet && !authorized && canAuthorize && (
            <form onSubmit={handleAuthorize} className="auth-form">
              <h3>Authorize OJT Completion</h3>
              <p>Reaching the required hours does not mark the OJT complete automatically. Confirm completion below.</p>
              {formError && <div className="alert alert-error">{formError}</div>}
              <div className="form-grid">
                <label className="field">
                  <span>Authorized By *</span>
                  <input
                    value={form.authorized_by}
                    onChange={(event) => setForm((current) => ({ ...current, authorized_by: event.target.value }))}
                    placeholder="Supervisor or OJT coordinator name"
                    required
                    className="form-input"
                  />
                </label>
                <label className="field">
                  <span>Completion Date *</span>
                  <input
                    type="date"
                    value={form.completion_date}
                    onChange={(event) => setForm((current) => ({ ...current, completion_date: event.target.value }))}
                    required
                    className="form-input"
                  />
                </label>
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Authorizing...' : 'Mark OJT as Completed'}
              </button>
            </form>
          )}

          {status.allMet && !authorized && !canAuthorize && (
            <div className="alert alert-info">
              All OJT requirements are complete. Your certificate is awaiting final verification and authorization
              from your supervisor or OJT coordinator.
            </div>
          )}

          {authorized && (
            <div className="authorized-box">
              <h3>OJT Completion Authorized</h3>
              <dl className="detail-grid">
                <div><dt>Authorized By</dt><dd>{status.authorizedBy || '—'}</dd></div>
                <div><dt>Completion Date</dt><dd>{formatDate(status.completionDate)}</dd></div>
              </dl>
              {canRevoke && (
                <button type="button" className="btn btn-secondary" onClick={() => setRevokeOpen(true)}>
                  Revoke Authorization
                </button>
              )}
            </div>
          )}

          <div className="certificate-summary">
            <h3>Certificate Details</h3>
            <dl className="detail-grid">
              <div><dt>Student</dt><dd>{profile.full_name}</dd></div>
              <div><dt>Student ID</dt><dd>{profile.student_id}</dd></div>
              <div><dt>Course / Year</dt><dd>{[profile.course, profile.year_level].filter(Boolean).join(' - ') || '—'}</dd></div>
              <div><dt>School</dt><dd>{profile.school_name || '—'}</dd></div>
              <div><dt>Company</dt><dd>{company?.company_name || '—'}</dd></div>
              <div><dt>Supervisor</dt><dd>{supervisor ? [supervisor.supervisor_name, supervisor.position].filter(Boolean).join(', ') : '—'}</dd></div>
              <div><dt>Total Hours</dt><dd>{formatHours(status.completedHours)}</dd></div>
              <div><dt>OJT Period</dt><dd>{formatDate(profile.ojt_start_date)} to {formatDate(profile.ojt_end_date)}</dd></div>
            </dl>
          </div>
        </section>

        <section className="card certificate-preview">
          <div className="card-heading">
            <div>
              <h2>Certificate Preview</h2>
              <p>A formal PDF with signature areas for the school and company.</p>
            </div>
          </div>

          {authorized ? (
            <>
              <div className="certificate-actions">
                <a className="btn btn-primary" href={previewUrl} target="_blank" rel="noreferrer">
                  <Printer size={15} strokeWidth={1.8} />
                  Open &amp; print
                </a>
                <a className="btn btn-secondary" href="/api/certificate?download=1">
                  <Download size={15} strokeWidth={1.8} />
                  Download PDF
                </a>
                <button type="button" className="btn btn-secondary" onClick={() => setPreviewKey(Date.now())}>
                  <RefreshCw size={15} strokeWidth={1.8} />
                  Refresh preview
                </button>
              </div>
              <iframe
                key={previewKey}
                title="OJT Completion Certificate preview"
                src={previewUrl}
                className="certificate-frame"
              />
              <p className="muted">
                Use the Open and Print button to open the PDF in your browser's PDF viewer, then print or save it.
              </p>
            </>
          ) : (
            <div className="locked-panel">
              <div className="lock-mark">PDF</div>
              <h3>Certificate locked</h3>
              <p>
                {status.allMet
                  ? 'Your requirements are complete. The certificate will unlock after your OJT completion is verified and authorized by your supervisor or coordinator.'
                  : 'The certificate becomes available after all requirements are met and your completion is verified and authorized.'}
              </p>
            </div>
          )}
        </section>
      </div>

      {canRevoke && (
        <ConfirmDialog
          open={revokeOpen}
          title="Revoke completion authorization?"
          message="This will mark the OJT as in progress again and lock the certificate until completion is authorized once more."
          confirmLabel="Revoke Authorization"
          busy={revoking}
          onConfirm={handleRevoke}
          onCancel={() => setRevokeOpen(false)}
        />
      )}
    </div>
  );
}
