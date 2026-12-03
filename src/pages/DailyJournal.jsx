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
import useDebounce from '../hooks/useDebounce';
import {
  canEditRecord,
  canRequestCorrection,
  formatStatus,
} from '../utils/recordStatus';
import { formatDate, todayISO, truncate } from '../utils/format';

const emptyForm = {
  entry_date: todayISO(),
  assigned_tasks: '',
  activities_performed: '',
  skills_learned: '',
  challenges: '',
  solutions: '',
  reflection: '',
};

export default function DailyJournal() {
  const notify = useNotify();
  const { user } = useAuth();
  const recordsLocked = user?.completion_status === 'completed';
  const formRef = useRef(null);
  const [journals, setJournals] = useState([]);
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

  function loadJournals() {
    setLoading(true);
    setError('');
    return api
      .get('/journals', { search: debouncedSearch, from: filters.from, to: filters.to })
      .then(setJournals)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/journals', { search: debouncedSearch, from: filters.from, to: filters.to })
      .then((data) => {
        if (active) setJournals(data);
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
    setForm({ ...emptyForm, entry_date: todayISO() });
    setEditingId(null);
    setFormOpen(true);
    setError('');
    scrollToForm();
  }

  function openEdit(journal) {
    setForm({
      entry_date: journal.entry_date,
      assigned_tasks: journal.assigned_tasks || '',
      activities_performed: journal.activities_performed || '',
      skills_learned: journal.skills_learned || '',
      challenges: journal.challenges || '',
      solutions: journal.solutions || '',
      reflection: journal.reflection || '',
    });
    setEditingId(journal.id);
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
        await api.put(`/journals/${editingId}`, form);
        notify.success('Journal entry updated successfully.');
      } else {
        await api.post('/journals', form);
        notify.success('Journal entry saved successfully.');
      }
      closeForm();
      await loadJournals();
    } catch (err) {
      setError(err.message);
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitRecord(journal) {
    setSubmittingId(journal.id);
    try {
      await api.post(`/workflow/journal/${journal.id}/submit`, {});
      notify.success('Journal entry submitted for review.');
      await loadJournals();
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
      await api.delete(`/journals/${deleteTarget.id}`, { reason });
      notify.success('Journal entry deleted successfully.');
      setDeleteTarget(null);
      if (selected?.id === deleteTarget.id) setSelected(null);
      await loadJournals();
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

  function clearFilters() {
    setFilters({ search: '', from: '', to: '' });
  }

  return (
    <div>
      <PageHeader
        title="Daily OJT Journal"
        subtitle="Document tasks, activities, skills, challenges, solutions, and daily reflections."
      >
        {!recordsLocked && (
          <button type="button" className="btn btn-accent" onClick={openNew}>
            <Plus size={16} strokeWidth={1.9} />
            New journal entry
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
          <span>Search entries</span>
            <input
              name="search"
              value={filters.search}
              onChange={updateFilter}
              placeholder="Search tasks, skills, challenges..."
              className="form-input"
            />
        </label>
        <label className="field">
          <span>From date</span>
          <input type="date" name="from" value={filters.from} onChange={updateFilter} className="form-input" />
        </label>
        <label className="field">
          <span>To date</span>
          <input type="date" name="to" value={filters.to} onChange={updateFilter} className="form-input" />
        </label>
        <button type="button" className="btn btn-secondary" onClick={clearFilters}>Clear</button>
      </div>

      {formOpen && (
        <form className="card journal-editor" ref={formRef} onSubmit={handleSubmit}>
          <div className="journal-editor-header">
            <div>
              <span className="section-kicker">{editingId ? 'Editing entry' : 'New entry'}</span>
              <h2>{editingId ? 'Edit journal entry' : 'Write today\'s journal'}</h2>
              <p>Record what happened during your OJT day in your own words.</p>
            </div>
            <label className="field journal-date-field">
              <span>Date *</span>
              <input type="date" name="entry_date" value={form.entry_date} onChange={handleChange} required className="form-input" />
            </label>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-grid journal-fields">
            <div className="form-section-label full">Assignment and activities</div>
            <label className="field full">
              <span>Assigned Tasks *</span>
              <textarea name="assigned_tasks" rows="2" value={form.assigned_tasks} onChange={handleChange} required className="form-input" />
            </label>
            <label className="field full">
              <span>Activities Performed *</span>
              <textarea name="activities_performed" rows="3" value={form.activities_performed} onChange={handleChange} required className="form-input" />
            </label>

            <div className="form-section-label full">Learning and reflection</div>
            <label className="field full">
              <span>Skills and Knowledge Learned</span>
              <textarea name="skills_learned" rows="2" value={form.skills_learned} onChange={handleChange} className="form-input" />
            </label>
            <label className="field">
              <span>Challenges Encountered</span>
              <textarea name="challenges" rows="3" value={form.challenges} onChange={handleChange} className="form-input" />
            </label>
            <label className="field">
              <span>Solutions or Actions Taken</span>
              <textarea name="solutions" rows="3" value={form.solutions} onChange={handleChange} className="form-input" />
            </label>
            <label className="field full">
              <span>Daily Reflection</span>
              <textarea name="reflection" rows="3" value={form.reflection} onChange={handleChange} className="form-input" />
            </label>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={closeForm} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update entry' : 'Save entry'}
            </button>
          </div>
        </form>
      )}

      <section className="card">
        <div className="card-heading">
          <div>
            <span className="panel-kicker">Journal history</span>
            <h2>Recorded entries</h2>
            <p>{journals.length} record{journals.length === 1 ? '' : 's'} found.</p>
          </div>
        </div>

        {loading ? (
          <Loader label="Loading journal entries..." />
        ) : error && journals.length === 0 ? (
          <EmptyState title="Unable to load journals" message={error} />
        ) : journals.length === 0 ? (
          <EmptyState title="No journal entries found" message="Create a new entry or adjust your search filters." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Assigned Tasks</th>
                  <th>Activities Performed</th>
                  <th>Skills Learned</th>
                  <th>Status</th>
                  <th className="no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {journals.map((journal) => (
                  <tr key={journal.id}>
                    <td className="nowrap">{formatDate(journal.entry_date)}</td>
                    <td>{truncate(journal.assigned_tasks, 40)}</td>
                    <td>{truncate(journal.activities_performed, 45)}</td>
                    <td>{truncate(journal.skills_learned, 35)}</td>
                    <td><StatusBadge status={journal.status}>{formatStatus(journal.status)}</StatusBadge></td>
                    <td className="no-print">
                      <div className="actions">
                        <button type="button" className="btn btn-small" onClick={() => setSelected(journal)}>View</button>
                        {canEditRecord(user, journal) && (
                          <>
                            <button type="button" className="btn btn-small btn-secondary" onClick={() => openEdit(journal)}>Edit</button>
                            <button
                              type="button"
                              className="btn btn-small btn-secondary"
                              onClick={() => handleSubmitRecord(journal)}
                              disabled={submittingId === journal.id}
                            >
                              {submittingId === journal.id ? 'Submitting...' : 'Submit'}
                            </button>
                            <button type="button" className="btn btn-small btn-danger" onClick={() => setDeleteTarget(journal)}>Delete</button>
                          </>
                        )}
                        {canRequestCorrection(user, journal) && (
                          <button type="button" className="btn btn-small btn-secondary" onClick={() => setCorrectionTarget(journal)}>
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
        <Modal title={`Journal Entry - ${formatDate(selected.entry_date)}`} onClose={() => setSelected(null)} wide>
          <div className="detail-stack">
            <div><span>Assigned Tasks</span><p>{selected.assigned_tasks || '—'}</p></div>
            <div><span>Activities Performed</span><p>{selected.activities_performed || '—'}</p></div>
            <div><span>Skills and Knowledge Learned</span><p>{selected.skills_learned || '—'}</p></div>
            <div><span>Challenges Encountered</span><p>{selected.challenges || '—'}</p></div>
            <div><span>Solutions or Actions Taken</span><p>{selected.solutions || '—'}</p></div>
            <div><span>Daily Reflection</span><p>{selected.reflection || '—'}</p></div>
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
                Edit Entry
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
        title="Delete journal entry?"
        message={deleteTarget ? `This will permanently delete the journal entry dated ${formatDate(deleteTarget.entry_date)}.` : ''}
        busy={deleting}
        withReason
        reasonLabel="Reason for deletion"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {correctionTarget && (
        <CorrectionRequestModal
          recordType="journal"
          recordId={correctionTarget.id}
          onClose={() => setCorrectionTarget(null)}
          onSuccess={() => setCorrectionTarget(null)}
        />
      )}
    </div>
  );
}
