import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loader, { EmptyState } from '../components/Loader';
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
  date: todayISO(),
  new_skills: '',
  knowledge_gained: '',
  challenges: '',
  areas_for_improvement: '',
  personal_reflection: '',
};

export default function LearningReflections() {
  const notify = useNotify();
  const { user } = useAuth();
  const formRef = useRef(null);
  const [reflections, setReflections] = useState([]);
  const [filters, setFilters] = useState({ search: '', from: '', to: '' });
  const debouncedSearch = useDebounce(filters.search);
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

  function loadReflections() {
    setLoading(true);
    setError('');
    return api
      .get('/reflections', { search: debouncedSearch, from: filters.from, to: filters.to })
      .then(setReflections)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/reflections', { search: debouncedSearch, from: filters.from, to: filters.to })
      .then((data) => {
        if (active) setReflections(data);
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
    setForm({ ...emptyForm, date: todayISO() });
    setEditingId(null);
    setFormOpen(true);
    setError('');
    scrollToForm();
  }

  function openEdit(record) {
    setForm({
      date: record.date,
      new_skills: record.new_skills || '',
      knowledge_gained: record.knowledge_gained || '',
      challenges: record.challenges || '',
      areas_for_improvement: record.areas_for_improvement || '',
      personal_reflection: record.personal_reflection || '',
    });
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
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await api.put(`/reflections/${editingId}`, form);
        notify.success('Learning reflection updated successfully.');
      } else {
        await api.post('/reflections', form);
        notify.success('Learning reflection saved successfully.');
      }
      closeForm();
      await loadReflections();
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
      await api.post(`/workflow/reflection/${record.id}/submit`, {});
      notify.success('Learning reflection submitted for review.');
      await loadReflections();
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
      await api.delete(`/reflections/${deleteTarget.id}`, { reason });
      notify.success('Learning reflection deleted successfully.');
      setDeleteTarget(null);
      await loadReflections();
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
        title="Learning Experiences and Reflections"
        subtitle="Keep a personal record of new skills, knowledge, challenges, and self-improvement."
      >
        <button type="button" className="btn btn-accent" onClick={openNew}>Add Reflection</button>
      </PageHeader>

      <div className="card toolbar no-print">
        <label className="field">
          <span>Search reflections</span>
          <input
            name="search"
            value={filters.search}
            onChange={updateFilter}
            placeholder="Search skills, knowledge, challenges..."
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
              <h2>{editingId ? 'Edit Learning Reflection' : 'Add Learning Reflection'}</h2>
              <p>Reflect on what you learned and where you can improve.</p>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-grid">
            <label className="field">
              <span>Date *</span>
              <input type="date" name="date" value={form.date} onChange={handleChange} required className="form-input" />
            </label>
            <label className="field full">
              <span>New Skills Learned</span>
              <textarea name="new_skills" rows="2" value={form.new_skills} onChange={handleChange} className="form-input" />
            </label>
            <label className="field full">
              <span>Knowledge Gained</span>
              <textarea name="knowledge_gained" rows="2" value={form.knowledge_gained} onChange={handleChange} className="form-input" />
            </label>
            <label className="field">
              <span>Challenges Experienced</span>
              <textarea name="challenges" rows="3" value={form.challenges} onChange={handleChange} className="form-input" />
            </label>
            <label className="field">
              <span>Areas for Improvement</span>
              <textarea name="areas_for_improvement" rows="3" value={form.areas_for_improvement} onChange={handleChange} className="form-input" />
            </label>
            <label className="field full">
              <span>Personal Reflection *</span>
               <textarea name="personal_reflection" rows="3" value={form.personal_reflection} onChange={handleChange} required className="form-input" />
            </label>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={closeForm} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Reflection' : 'Save Reflection'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <Loader label="Loading learning reflections..." />
      ) : error && reflections.length === 0 ? (
        <div className="card"><EmptyState title="Unable to load reflections" message={error} /></div>
      ) : reflections.length === 0 ? (
        <div className="card">
          <EmptyState title="No learning reflections yet" message="Document your personal learning experiences." />
        </div>
      ) : (
        <div className="reflection-grid">
          {reflections.map((record) => (
            <article className="card reflection-card" key={record.id}>
              <div className="reflection-head">
                <div className="reflection-meta">
                  <span className="date-pill">{formatDate(record.date)}</span>
                  <StatusBadge status={record.status}>{formatStatus(record.status)}</StatusBadge>
                </div>
                <div className="actions no-print">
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
              </div>
              <h3>Learning Reflection</h3>
              <p className="reflection-text">{truncate(record.personal_reflection, 220)}</p>
              <dl className="compact-details">
                <div><dt>New Skills</dt><dd>{record.new_skills || '—'}</dd></div>
                <div><dt>Knowledge Gained</dt><dd>{record.knowledge_gained || '—'}</dd></div>
                <div><dt>Challenges</dt><dd>{record.challenges || '—'}</dd></div>
                <div><dt>Areas for Improvement</dt><dd>{record.areas_for_improvement || '—'}</dd></div>
              </dl>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete learning reflection?"
        message={deleteTarget ? `This will permanently delete the reflection dated ${formatDate(deleteTarget.date)}.` : ''}
        busy={deleting}
        withReason
        reasonLabel="Reason for deletion"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {correctionTarget && (
        <CorrectionRequestModal
          recordType="reflection"
          recordId={correctionTarget.id}
          onClose={() => setCorrectionTarget(null)}
          onSuccess={() => setCorrectionTarget(null)}
        />
      )}
    </div>
  );
}
