import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loader, { EmptyState } from '../components/Loader';
import ConfirmDialog from '../components/ConfirmDialog';
import CorrectionRequestModal from '../components/CorrectionRequestModal';
import StatusBadge from '../components/StatusBadge';
import ProgressBar from '../components/ProgressBar';
import { useNotify } from '../components/Notification';
import { useAuth } from '../context/AuthContext';
import {
  canEditRecord,
  canRequestCorrection,
  formatStatus,
} from '../utils/recordStatus';
import { calculateHours, formatDate, formatHours, formatTime, todayISO } from '../utils/format';

const emptyForm = {
  date: todayISO(),
  time_in: '08:00',
  time_out: '17:00',
  reason: '',
};

export default function Attendance() {
  const notify = useNotify();
  const { user } = useAuth();
  const recordsLocked = user?.completion_status === 'completed';
  const formRef = useRef(null);
  const [records, setRecords] = useState([]);
  const [filters, setFilters] = useState({ from: '', to: '' });
  const [profile, setProfile] = useState(null);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [correctionTarget, setCorrectionTarget] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);

  function loadOverview() {
    return Promise.all([api.get('/profile'), api.get('/dashboard')])
      .then(([profileData, dashboardData]) => {
        setProfile(profileData);
        setOverview(dashboardData);
      })
      .catch(() => {});
  }

  useEffect(() => {
    loadOverview();
  }, []);

  function loadRecords() {
    setLoading(true);
    setError('');
    return api
      .get('/attendance', filters)
      .then(setRecords)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/attendance', filters)
      .then((data) => {
        if (active) setRecords(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters]);

  const previewHours = calculateHours(form.time_in, form.time_out);
  const totalHours = records.reduce((sum, record) => sum + Number(record.total_hours || 0), 0);
  const accumulatedHours = Number(overview?.stats?.totalHours) || totalHours;
  const attendanceDays = Number(overview?.stats?.attendanceDays) || 0;
  const requiredHours = Number(profile?.required_hours) || 0;
  const remainingHours = Math.max(requiredHours - accumulatedHours, 0);
  const progressPercent = requiredHours
    ? Math.min(100, Math.round((accumulatedHours / requiredHours) * 1000) / 10)
    : 0;
  const todayRecord = (overview?.recentAttendance || []).find((record) => record.date === todayISO());
  const invalidTime = Boolean(form.time_in && form.time_out && previewHours <= 0);

  function scrollToForm() {
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  function openNew() {
    if (recordsLocked) return;
    setForm({ ...emptyForm, date: todayISO() });
    setEditingId(null);
    setFormOpen(true);
    setError('');
    scrollToForm();
  }

  function openEdit(record) {
    setForm({ date: record.date, time_in: record.time_in, time_out: record.time_out, reason: '' });
    setEditingId(record.id);
    setFormOpen(true);
    setError('');
    scrollToForm();
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (invalidTime) {
      setError('Time out must be later than time in.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await api.put(`/attendance/${editingId}`, form);
        notify.success('Attendance record updated successfully.');
      } else {
        await api.post('/attendance', form);
        notify.success('Attendance record saved successfully.');
      }
      closeForm();
      await loadRecords();
      await loadOverview();
    } catch (err) {
      setError(err.message);
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitRecord(record) {
    setSubmittingId(record.id);
    try {
      await api.post(`/workflow/attendance/${record.id}/submit`, {});
      notify.success('Attendance record submitted for review.');
      await loadRecords();
      await loadOverview();
    } catch (err) {
      notify.error(err.message);
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleDelete(reason) {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/attendance/${deleteTarget.id}`, { reason });
      notify.success('Attendance record deleted successfully.');
      setDeleteTarget(null);
      await loadRecords();
      await loadOverview();
    } catch (err) {
      notify.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  function updateFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  return (
    <div>
      <PageHeader
        title="Attendance / Daily Time Record"
        subtitle="Record daily time in and time out. Rendered hours are calculated automatically."
      >
        {!recordsLocked && (
          <button type="button" className="btn btn-accent" onClick={openNew}>
            <Plus size={16} strokeWidth={1.9} />
            Record attendance
          </button>
        )}
      </PageHeader>

      {recordsLocked && (
        <div className="alert alert-info">
          Your OJT completion is authorized. Records can only be changed through an approved correction request.
        </div>
      )}

      <section className="attendance-summary-panel">
        <div className="panel-heading">
          <div>
            <span className="panel-kicker">Accumulated time</span>
            <h2>Training hours</h2>
          </div>
          <StatusBadge status={todayRecord ? 'completed' : 'pending'}>
            {todayRecord ? 'Logged today' : 'No entry today'}
          </StatusBadge>
        </div>

        <div className="attendance-summary-main">
          <div className="attendance-hours-number">
            <strong>{formatHours(accumulatedHours)}</strong>
            <span>of {formatHours(requiredHours)} required hours</span>
          </div>
          <div className="attendance-summary-aside">
            <div>
              <span>Remaining</span>
              <strong>{formatHours(remainingHours)} hrs</strong>
            </div>
            <div>
              <span>Days logged</span>
              <strong>{attendanceDays}</strong>
            </div>
          </div>
        </div>

        <ProgressBar value={progressPercent} label="Accumulated training hours" />

        <p className="attendance-view-note">
          {records.length} record{records.length === 1 ? '' : 's'} in view totaling {formatHours(totalHours)} hours.
        </p>
      </section>

      <div className="card toolbar no-print">
        <label className="field">
          <span>From date</span>
          <input type="date" name="from" value={filters.from} onChange={updateFilter} className="form-input" />
        </label>
        <label className="field">
          <span>To date</span>
          <input type="date" name="to" value={filters.to} onChange={updateFilter} className="form-input" />
        </label>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setFilters({ from: '', to: '' })}
        >
          Clear
        </button>
      </div>

      {formOpen && (
        <form className="card" ref={formRef} onSubmit={handleSubmit}>
          <div className="card-heading">
            <div>
              <h2>{editingId ? 'Edit Attendance Record' : 'Record Daily Attendance'}</h2>
              <p>Only one attendance record is allowed per date.</p>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-grid">
            <label className="field">
              <span>Date *</span>
              <input type="date" name="date" value={form.date} onChange={handleChange} required className="form-input" />
            </label>
            <label className="field">
              <span>Time In *</span>
              <input type="time" name="time_in" value={form.time_in} onChange={handleChange} required className="form-input" />
            </label>
            <label className="field">
              <span>Time Out *</span>
              <input type="time" name="time_out" value={form.time_out} onChange={handleChange} required className="form-input" />
            </label>
            <div className="field">
              <span>Total Hours Rendered</span>
              <div className={`calculated-value ${invalidTime ? 'invalid' : ''}`}>
                {invalidTime ? 'Invalid time range' : `${formatHours(previewHours)} hours`}
              </div>
            </div>
            {editingId && (
              <label className="field full">
                <span>Reason for Correction *</span>
                <textarea
                  name="reason"
                  rows="2"
                  value={form.reason}
                  onChange={handleChange}
                  placeholder="Explain why this attendance record is being corrected."
                  required
                  className="form-input"
                />
              </label>
            )}
          </div>

          {invalidTime && (
            <p className="form-hint error-text">Time out must be later than time in. Break time is not deducted.</p>
          )}

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={closeForm} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving || invalidTime}>
              {saving ? 'Saving...' : editingId ? 'Update Record' : 'Save Record'}
            </button>
          </div>
        </form>
      )}

      <section className="card">
        <div className="card-heading">
          <div>
            <h2>Attendance History</h2>
            <p>Daily time records ordered from the most recent date.</p>
          </div>
        </div>

        {loading ? (
          <Loader label="Loading attendance records..." />
        ) : error && records.length === 0 ? (
          <EmptyState title="Unable to load attendance" message={error} />
        ) : records.length === 0 ? (
          <EmptyState title="No attendance records found" message="Record your daily time in and time out to begin." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time In</th>
                  <th>Time Out</th>
                  <th>Total Hours</th>
                  <th>Status</th>
                  <th className="no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td className="nowrap">{formatDate(record.date)}</td>
                    <td>{formatTime(record.time_in)}</td>
                    <td>{formatTime(record.time_out)}</td>
                    <td><strong>{formatHours(record.total_hours)}</strong></td>
                    <td><StatusBadge status={record.status}>{formatStatus(record.status)}</StatusBadge></td>
                    <td className="no-print">
                      <div className="actions">
                        {canEditRecord(user, record) && (
                          <>
                            <button type="button" className="btn btn-small btn-secondary" onClick={() => openEdit(record)}>Edit</button>
                            <button
                              type="button"
                              className="btn btn-small btn-secondary"
                              onClick={() => handleSubmitRecord(record)}
                              disabled={submittingId === record.id}
                            >
                              {submittingId === record.id ? 'Submitting...' : 'Submit'}
                            </button>
                            <button type="button" className="btn btn-small btn-danger" onClick={() => setDeleteTarget(record)}>Delete</button>
                          </>
                        )}
                        {canRequestCorrection(user, record) && (
                          <button type="button" className="btn btn-small btn-secondary" onClick={() => setCorrectionTarget(record)}>
                            Request correction
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete attendance record?"
        message={deleteTarget ? `This will permanently delete the attendance record for ${formatDate(deleteTarget.date)}.` : ''}
        busy={deleting}
        withReason
        reasonLabel="Reason for deletion"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {correctionTarget && (
        <CorrectionRequestModal
          recordType="attendance"
          recordId={correctionTarget.id}
          onClose={() => setCorrectionTarget(null)}
          onSuccess={() => setCorrectionTarget(null)}
        />
      )}
    </div>
  );
}
