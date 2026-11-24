import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loader, { EmptyState } from '../components/Loader';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import CorrectionRequestModal from '../components/CorrectionRequestModal';
import StatusBadge from '../components/StatusBadge';
import { useNotify } from '../components/Notification';
import { useAuth } from '../context/AuthContext';
import {
  canEditRecord,
  canRequestCorrection,
  formatStatus,
} from '../utils/recordStatus';
import useDebounce from '../hooks/useDebounce';
import { formatDate, todayISO, truncate } from '../utils/format';

const emptyForm = {
  week_number: '1',
  start_date: todayISO(),
  end_date: todayISO(),
  tasks_completed: '',
  skills_acquired: '',
  challenges: '',
  reflection: '',
};

export default function WeeklyReport() {
  const notify = useNotify();
  const { user } = useAuth();
  const recordsLocked = user?.completion_status === 'completed';
  const formRef = useRef(null);
  const [reports, setReports] = useState([]);
  const [filters, setFilters] = useState({ search: '', from: '', to: '' });
  const debouncedSearch = useDebounce(filters.search);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [correctionTarget, setCorrectionTarget] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);

  function loadReports() {
    setLoading(true);
    setError('');
    return api
      .get('/weekly-reports', { search: debouncedSearch, from: filters.from, to: filters.to })
      .then(setReports)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/weekly-reports', { search: debouncedSearch, from: filters.from, to: filters.to })
      .then((data) => {
        if (active) setReports(data);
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
  }, [debouncedSearch, filters.from, filters.to]);

  function scrollToForm() {
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  function openNew() {
    if (recordsLocked) return;
    const nextWeek = reports.length
      ? Math.max(...reports.map((report) => Number(report.week_number))) + 1
      : 1;
    setForm({ ...emptyForm, week_number: String(nextWeek) });
    setEditingId(null);
    setFormOpen(true);
    setError('');
    scrollToForm();
  }

  function openEdit(report) {
    setForm({
      week_number: String(report.week_number),
      start_date: report.start_date,
      end_date: report.end_date,
      tasks_completed: report.tasks_completed || '',
      skills_acquired: report.skills_acquired || '',
      challenges: report.challenges || '',
      reflection: report.reflection || '',
    });
    setEditingId(report.id);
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
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await api.put(`/weekly-reports/${editingId}`, form);
        notify.success('Weekly report updated successfully.');
      } else {
        await api.post('/weekly-reports', form);
        notify.success('Weekly report saved successfully.');
      }
      closeForm();
      await loadReports();
    } catch (err) {
      setError(err.message);
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitRecord(report) {
    setSubmittingId(report.id);
    try {
      await api.post(`/workflow/weekly_report/${report.id}/submit`, {});
      notify.success('Weekly report submitted for review.');
      await loadReports();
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
      await api.delete(`/weekly-reports/${deleteTarget.id}`, { reason });
      notify.success('Weekly report deleted successfully.');
      setDeleteTarget(null);
      if (selected?.id === deleteTarget.id) setSelected(null);
      await loadReports();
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
        title="Weekly Accomplishment Report"
        subtitle="Summarize completed tasks, acquired skills, challenges, and weekly reflections."
      >
        {!recordsLocked && (
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Plus size={16} strokeWidth={1.9} />
            New weekly report
          </button>
        )}
      </PageHeader>

      {recordsLocked && (
        <div className="alert alert-info">
          Your OJT completion is authorized. Records can only be changed through an approved correction request.
        </div>
      )}

      <div className="card toolbar no-print">
        <label className="field">
          <span>Search reports</span>
          <input
            name="search"
            value={filters.search}
            onChange={updateFilter}
            placeholder="Search week number or accomplishments..."
          />
        </label>
        <label className="field">
          <span>From date</span>
          <input type="date" name="from" value={filters.from} onChange={updateFilter} />
        </label>
        <label className="field">
          <span>To date</span>
          <input type="date" name="to" value={filters.to} onChange={updateFilter} />
        </label>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setFilters({ search: '', from: '', to: '' })}
        >
          Clear
        </button>
      </div>

      {formOpen && (
        <form className="card" ref={formRef} onSubmit={handleSubmit}>
          <div className="card-heading">
            <div>
              <h2>{editingId ? 'Edit Weekly Report' : 'New Weekly Report'}</h2>
              <p>Each week number can only be used once.</p>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-grid">
            <label className="field">
              <span>Week Number *</span>
              <input type="number" min="1" name="week_number" value={form.week_number} onChange={handleChange} required />
            </label>
            <div className="field" />
            <label className="field">
              <span>Start Date *</span>
              <input type="date" name="start_date" value={form.start_date} onChange={handleChange} required />
            </label>
            <label className="field">
              <span>End Date *</span>
              <input type="date" name="end_date" value={form.end_date} onChange={handleChange} required />
            </label>
            <label className="field full">
              <span>Tasks Completed *</span>
              <textarea name="tasks_completed" rows="3" value={form.tasks_completed} onChange={handleChange} required />
            </label>
            <label className="field full">
              <span>Skills and Knowledge Acquired</span>
              <textarea name="skills_acquired" rows="2" value={form.skills_acquired} onChange={handleChange} />
            </label>
            <label className="field full">
              <span>Challenges Encountered</span>
              <textarea name="challenges" rows="2" value={form.challenges} onChange={handleChange} />
            </label>
            <label className="field full">
              <span>Weekly Reflection</span>
              <textarea name="reflection" rows="3" value={form.reflection} onChange={handleChange} />
            </label>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={closeForm} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Report' : 'Save Report'}
            </button>
          </div>
        </form>
      )}

      <section className="card">
        <div className="card-heading">
          <div>
            <span className="panel-kicker">Report history</span>
            <h2>Saved weekly reports</h2>
            <p>{reports.length} report{reports.length === 1 ? '' : 's'} found.</p>
          </div>
        </div>

        {loading ? (
          <Loader label="Loading weekly reports..." />
        ) : error && reports.length === 0 ? (
          <EmptyState title="Unable to load reports" message={error} />
        ) : reports.length === 0 ? (
          <EmptyState title="No weekly reports found" message="Create your first weekly accomplishment report." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Week</th>
                  <th>Period</th>
                  <th>Tasks Completed</th>
                  <th>Skills Acquired</th>
                  <th>Status</th>
                  <th className="no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.id}>
                    <td className="nowrap"><strong>Week {report.week_number}</strong></td>
                    <td className="nowrap">{formatDate(report.start_date)} - {formatDate(report.end_date)}</td>
                    <td>{truncate(report.tasks_completed, 45)}</td>
                    <td>{truncate(report.skills_acquired, 35)}</td>
                    <td><StatusBadge status={report.status}>{formatStatus(report.status)}</StatusBadge></td>
                    <td className="no-print">
                      <div className="actions">
                        <button type="button" className="btn btn-small" onClick={() => setSelected(report)}>View</button>
                        {canEditRecord(user, report) && (
                          <>
                            <button type="button" className="btn btn-small btn-secondary" onClick={() => openEdit(report)}>Edit</button>
                            <button
                              type="button"
                              className="btn btn-small btn-secondary"
                              onClick={() => handleSubmitRecord(report)}
                              disabled={submittingId === report.id}
                            >
                              {submittingId === report.id ? 'Submitting...' : 'Submit'}
                            </button>
                            <button type="button" className="btn btn-small btn-danger" onClick={() => setDeleteTarget(report)}>Delete</button>
                          </>
                        )}
                        {canRequestCorrection(user, report) && (
                          <button type="button" className="btn btn-small btn-secondary" onClick={() => setCorrectionTarget(report)}>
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

      {selected && (
        <Modal title={`Week ${selected.week_number} Accomplishment Report`} onClose={() => setSelected(null)} wide>
          <p className="modal-period">{formatDate(selected.start_date)} - {formatDate(selected.end_date)}</p>
          <div className="detail-stack">
            <div><span>Tasks Completed</span><p>{selected.tasks_completed || '—'}</p></div>
            <div><span>Skills and Knowledge Acquired</span><p>{selected.skills_acquired || '—'}</p></div>
            <div><span>Challenges Encountered</span><p>{selected.challenges || '—'}</p></div>
            <div><span>Weekly Reflection</span><p>{selected.reflection || '—'}</p></div>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
            {canEditRecord(user, selected) && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setSelected(null);
                  openEdit(selected);
                }}
              >
                Edit Report
              </button>
            )}
            {canRequestCorrection(user, selected) && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setCorrectionTarget(selected);
                  setSelected(null);
                }}
              >
                Request Correction
              </button>
            )}
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete weekly report?"
        message={deleteTarget ?`This will permanently delete the report for Week ${deleteTarget.week_number}.` : ''}
        busy={deleting}
        withReason
        reasonLabel="Reason for deletion"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {correctionTarget && (
        <CorrectionRequestModal
          recordType="weekly_report"
          recordId={correctionTarget.id}
          onClose={() => setCorrectionTarget(null)}
          onSuccess={() => setCorrectionTarget(null)}
        />
      )}
    </div>
  );
}