import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loader, { EmptyState } from '../components/Loader';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { useNotify } from '../components/Notification';
import { useAuth } from '../context/AuthContext';
import { formatDate, todayISO, truncate } from '../utils/format';

const criteria = [
  { name: 'work_performance', label: 'Work Performance' },
  { name: 'attendance_punctuality', label: 'Attendance and Punctuality' },
  { name: 'communication_skills', label: 'Communication Skills' },
  { name: 'teamwork_cooperation', label: 'Teamwork and Cooperation' },
  { name: 'technical_skills', label: 'Technical Skills' },
  { name: 'work_attitude', label: 'Work Attitude' },
];

const emptyForm = {
  evaluation_date: todayISO(),
  work_performance: '4',
  attendance_punctuality: '4',
  communication_skills: '4',
  teamwork_cooperation: '4',
  technical_skills: '4',
  work_attitude: '4',
  supervisor_comments: '',
};

export default function SupervisorEvaluation() {
  const notify = useNotify();
  const { user } = useAuth();
  const canManage = ['admin', 'supervisor'].includes(user?.role);
  const canDelete = user?.role === 'admin';
  const formRef = useRef(null);
  const [evaluations, setEvaluations] = useState([]);
  const [profile, setProfile] = useState(null);
  const [supervisor, setSupervisor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  function loadEvaluations() {
    setLoading(true);
    setError('');
    return api
      .get('/evaluations')
      .then(setEvaluations)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/profile').catch(() => null),
      api.get('/supervisors').catch(() => null),
    ]).then(([profileData, supervisorData]) => {
      if (active) {
        setProfile(profileData);
        setSupervisor(supervisorData);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/evaluations')
      .then((data) => {
        if (active) setEvaluations(data);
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
  }, []);

  const computedAverage = (
    criteria.reduce((sum, item) => sum + Number(form[item.name] || 0), 0) / criteria.length
  ).toFixed(2);

  function scrollToForm() {
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  function openNew() {
    setForm({ ...emptyForm, evaluation_date: todayISO() });
    setEditingId(null);
    setFormOpen(true);
    setError('');
    scrollToForm();
  }

  function openEdit(record) {
    setForm({
      evaluation_date: record.evaluation_date,
      work_performance: String(record.work_performance),
      attendance_punctuality: String(record.attendance_punctuality),
      communication_skills: String(record.communication_skills),
      teamwork_cooperation: String(record.teamwork_cooperation),
      technical_skills: String(record.technical_skills),
      work_attitude: String(record.work_attitude),
      supervisor_comments: record.supervisor_comments || '',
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
        await api.put(`/evaluations/${editingId}`, form);
        notify.success('Supervisor evaluation updated successfully.');
      } else {
        await api.post('/evaluations', form);
        notify.success('Supervisor evaluation saved successfully.');
      }
      closeForm();
      await loadEvaluations();
    } catch (err) {
      setError(err.message);
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/evaluations/${deleteTarget.id}`);
      notify.success('Supervisor evaluation deleted successfully.');
      setDeleteTarget(null);
      if (selected?.id === deleteTarget.id) setSelected(null);
      await loadEvaluations();
    } catch (err) {
      notify.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Supervisor Evaluation"
        subtitle={
          canManage
            ? "Record the supervisor's assessment of performance, attendance, communication, teamwork, technical skills, and attitude."
            : 'Review the assessment submitted by your supervisor. Only supervisors and administrators can change evaluation records.'
        }
      >
        {canManage && (
          <button type="button" className="btn btn-accent" onClick={openNew}>
            <Plus size={16} strokeWidth={1.9} />
            Add evaluation
          </button>
        )}
      </PageHeader>

      <section className="context-strip">
        <div>
          <span>Student</span>
          <strong>{profile?.full_name || 'Student profile not set'}</strong>
          <small>{profile?.student_id || 'Complete the student profile'}</small>
        </div>
        <div>
          <span>Supervisor</span>
          <strong>{supervisor?.supervisor_name || 'Supervisor not set'}</strong>
          <small>{supervisor?.position || 'Position not set'}</small>
        </div>
        <div>
          <span>Company</span>
          <strong>{supervisor?.company_name || 'Company not set'}</strong>
          <small>{supervisor?.department || 'Department not set'}</small>
        </div>
      </section>

      {formOpen && canManage && (
        <form className="card" ref={formRef} onSubmit={handleSubmit}>
          <div className="card-heading">
            <div>
              <h2>{editingId ? 'Edit Supervisor Evaluation' : 'Add Supervisor Evaluation'}</h2>
              <p>Rate each criterion from 1 (Needs Improvement) to 5 (Outstanding). The overall rating is the average.</p>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-grid">
            <label className="field">
              <span>Evaluation Date *</span>
              <input type="date" name="evaluation_date" value={form.evaluation_date} onChange={handleChange} required className="form-input" />
            </label>
            <div className="field">
              <span>Overall Rating</span>
              <div className="calculated-value">{computedAverage} / 5.00</div>
            </div>

            {criteria.map((item) => (
              <label className="field" key={item.name}>
                <span>{item.label} *</span>
                <select name={item.name} value={form[item.name]} onChange={handleChange} required className="form-select">
                  <option value="5">5 - Outstanding</option>
                  <option value="4">4 - Very Good</option>
                  <option value="3">3 - Good</option>
                  <option value="2">2 - Fair</option>
                  <option value="1">1 - Needs Improvement</option>
                </select>
              </label>
            ))}

            <label className="field full">
              <span>Supervisor Comments</span>
              <textarea name="supervisor_comments" rows="4" value={form.supervisor_comments} onChange={handleChange} className="form-input" />
            </label>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={closeForm} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Evaluation' : 'Save Evaluation'}
            </button>
          </div>
        </form>
      )}

      <section className="card">
        <div className="card-heading">
          <div>
            <h2>Evaluation Results</h2>
            <p>{evaluations.length} evaluation record{evaluations.length === 1 ? '' : 's'}.</p>
          </div>
        </div>

        {loading ? (
          <Loader label="Loading evaluations..." />
        ) : error && evaluations.length === 0 ? (
          <EmptyState title="Unable to load evaluations" message={error} />
        ) : evaluations.length === 0 ? (
          <EmptyState
            title="No supervisor evaluations yet"
            message={
              canManage
                ? "Add an evaluation to record the supervisor's assessment."
                : 'Your supervisor has not submitted an evaluation yet.'
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Evaluation Date</th>
                  <th>Overall Rating</th>
                  <th>Supervisor Comments</th>
                  <th className="no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {evaluations.map((record) => (
                  <tr key={record.id}>
                    <td className="nowrap">{formatDate(record.evaluation_date)}</td>
                    <td><span className="rating-badge">{Number(record.overall_rating).toFixed(2)} / 5</span></td>
                    <td>{truncate(record.supervisor_comments, 70)}</td>
                    <td className="no-print">
                      <div className="actions">
                        <button type="button" className="btn btn-small" onClick={() => setSelected(record)}>View</button>
                        {canManage && (
                          <button type="button" className="btn btn-small btn-secondary" onClick={() => openEdit(record)}>Edit</button>
                        )}
                        {canDelete && (
                          <button type="button" className="btn btn-small btn-danger" onClick={() => setDeleteTarget(record)}>Delete</button>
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
        <Modal title={`Evaluation - ${formatDate(selected.evaluation_date)}`} onClose={() => setSelected(null)} wide>
          <div className="rating-summary">
            <span>Overall Rating</span>
            <strong>{Number(selected.overall_rating).toFixed(2)} / 5.00</strong>
          </div>
          <dl className="detail-grid">
            {criteria.map((item) => (
              <div key={item.name}>
                <dt>{item.label}</dt>
                <dd>{selected[item.name]} / 5</dd>
              </div>
            ))}
          </dl>
          <div className="detail-stack">
            <div><span>Supervisor Comments</span><p>{selected.supervisor_comments || '—'}</p></div>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
            {canManage && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setSelected(null);
                  openEdit(selected);
                }}
              >
                Edit Evaluation
              </button>
            )}
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete supervisor evaluation?"
        message={deleteTarget ? `This will permanently delete the evaluation dated ${formatDate(deleteTarget.evaluation_date)}.` : ''}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
