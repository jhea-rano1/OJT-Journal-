import { useEffect, useState } from 'react';
import { Search, User, Users, Clock3, Award, BarChart3, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loader from '../components/Loader';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { useNotify } from '../components/Notification';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatHours, todayISO } from '../utils/format';

const ROLE_LABELS = {
  student: 'Student',
  supervisor: 'Supervisor',
  admin: 'Administrator',
};

function emptyStats() {
  return {
    totalStudents: 0,
    totalAdmins: 0,
    totalSupervisors: 0,
    completedStudents: 0,
    inProgressStudents: 0,
    totalHours: 0,
    totalJournals: 0,
    totalWeeklyReports: 0,
    totalReflections: 0,
    totalPhotos: 0,
    pendingSubmissions: 0,
  };
}

export default function AdminDashboard() {
  const notify = useNotify();
  const { user } = useAuth();

  const [stats, setStats] = useState(emptyStats());
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ search: '', role: '', status: '' });
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [completeTarget, setCompleteTarget] = useState(null);
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [completingId, setCompletingId] = useState(null);
  const [revokingId, setRevokingId] = useState(null);

  function loadStats() {
    return api.get('/admin').then(setStats).catch((err) => setError(err.message));
  }

  function loadStudents() {
    return api.get('/admin/students').then(setStudents).catch((err) => setError(err.message));
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([loadStats(), loadStudents()])
      .then(() => {
        if (active) setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function reload() {
    setLoading(true);
    setError('');
    Promise.all([loadStats(), loadStudents()]).finally(() => setLoading(false));
  }

  function filteredStudents() {
    return students.filter((student) => {
      const search = filters.search.toLowerCase();
      const matchesSearch =
        !search ||
        student.full_name.toLowerCase().includes(search) ||
        student.student_id.toLowerCase().includes(search) ||
        (student.email || '').toLowerCase().includes(search);
      const matchesRole = !filters.role || student.role === filters.role;
      const matchesStatus = !filters.status || student.completion_status === filters.status;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }

  function roleBadge(role) {
    const variant = { admin: 'success', supervisor: 'info', student: 'neutral' }[role] || 'neutral';
    return (
      <StatusBadge status={variant}>{ROLE_LABELS[role] || role}</StatusBadge>
    );
  }

  function statusBadge(status) {
    const variant = status === 'completed' ? 'success' : 'neutral';
    return (
      <StatusBadge status={variant}>
        {status === 'completed' ? 'Completed' : 'In Progress'}
      </StatusBadge>
    );
  }

  function handleMarkComplete(student) {
    setCompleteTarget(student);
  }

  function handleRevokeComplete(student) {
    setRevokeTarget(student);
  }

  async function submitMarkComplete(formData) {
    if (!completeTarget) return;
    setCompletingId(completeTarget.id);
    try {
      await api.put(`/admin/students/${completeTarget.id}/complete`, {
        authorized_by: formData.authorized_by,
        completion_date: formData.completion_date,
      });
      notify.success(`${completeTarget.full_name} marked as completed.`);
      setCompleteTarget(null);
      reload();
    } catch (err) {
      notify.error(err.message);
    } finally {
      setCompletingId(null);
    }
  }

  async function submitRevokeComplete() {
    if (!revokeTarget) return;
    setRevokingId(revokeTarget.id);
    try {
      await api.delete(`/admin/students/${revokeTarget.id}/complete`);
      notify.success(`${revokeTarget.full_name} completion revoked.`);
      setRevokeTarget(null);
      reload();
    } catch (err) {
      notify.error(err.message);
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Admin Dashboard"
        subtitle="OJT program oversight, student progress tracking, and completion management."
      >
        <button
          type="button"
          className="btn btn-primary"
          onClick={reload}
          disabled={loading}
        >
          <RefreshCw size={16} strokeWidth={1.9} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </PageHeader>

      {error && <div className="alert alert-error">{error}</div>}

      <section className="stat-strip" aria-label="OJT program statistics">
        <div className="stat-strip-item">
          <span className="stat-strip-icon">
            <Users size={18} strokeWidth={1.8} />
          </span>
          <div>
            <span>Total Students</span>
            <strong>{stats.totalStudents}</strong>
            <small>{stats.completedStudents} completed</small>
          </div>
        </div>
        <div className="stat-strip-item">
          <span className="stat-strip-icon">
            <User size={18} strokeWidth={1.8} />
          </span>
          <div>
            <span>Admins &amp; Supervisors</span>
            <strong>{stats.totalAdmins + stats.totalSupervisors}</strong>
            <small>Program staff</small>
          </div>
        </div>
        <div className="stat-strip-item">
          <span className="stat-strip-icon">
            <Clock3 size={18} strokeWidth={1.8} />
          </span>
          <div>
            <span>Training Hours Logged</span>
            <strong>{formatHours(stats.totalHours)} hrs</strong>
            <span>{Math.round(stats.totalHours)} total hours</span>
          </div>
        </div>
        <div className="stat-strip-item">
          <span className="stat-strip-icon">
            <BarChart3 size={18} strokeWidth={1.8} />
          </span>
          <div>
            <span>Pending Submissions</span>
            <strong>{stats.pendingSubmissions}</strong>
            <small>Records awaiting review</small>
          </div>
        </div>
        <div className="stat-strip-item">
          <span className="stat-strip-icon">
            <Award size={18} strokeWidth={1.8} />
          </span>
          <div>
            <span>Journals &amp; Weekly Reports</span>
            <strong>{stats.totalJournals + stats.totalWeeklyReports}</strong>
            <small>Submitted records</small>
          </div>
        </div>
      </section>

      <section className="card toolbar no-print">
        <label className="field">
          <span>Search students</span>
          <Search size={16} strokeWidth={1.8} style={{ marginRight: 6 }} />
          <input
            name="search"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search by name, student ID, or email..."
            className="form-input"
          />
        </label>
        <label className="field">
          <span>Role</span>
          <select
            name="role"
            value={filters.role}
            onChange={(e) => setFilters({ ...filters, role: e.target.value })}
            className="form-select"
          >
            <option value="">All roles</option>
            <option value="student">Student</option>
            <option value="supervisor">Supervisor</option>
            <option value="admin">Administrator</option>
          </select>
        </label>
        <label className="field">
          <span>Status</span>
          <select
            name="status"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="form-select"
          >
            <option value="">All statuses</option>
            <option value="completed">Completed</option>
            <option value="in_progress">In Progress</option>
          </select>
        </label>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setFilters({ search: '', role: '', status: '' })}
        >
          Clear
        </button>
      </section>

      <section className="card">
        <div className="card-heading">
          <div>
            <span className="panel-kicker">Student roster</span>
            <h2>Managed students</h2>
            <p>{filteredStudents().length} of {students.length} student{students.length === 1 ? '' : 's'} displayed.</p>
          </div>
        </div>

        {loading ? (
          <Loader label="Loading student roster..." />
        ) : filteredStudents().length === 0 ? (
          <div className="card">
            <Loader.EmptyState title="No students found" message="Adjust your search or filter criteria." />
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Course / Year</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Hours</th>
                  <th>Journals</th>
                  <th>Weekly Reports</th>
                  <th>Pending</th>
                  <th className="no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents().map((student) => (
                  <tr key={student.id}>
                    <td>
                      <strong>{student.full_name}</strong>
                      <br />
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        {student.email || '—'}
                      </span>
                    </td>
                    <td className="nowrap">{student.student_id}</td>
                    <td>
                      {student.course || '—'}
                      <br />
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        {student.year_level || '—'}
                      </span>
                    </td>
                    <td>{roleBadge(student.role)}</td>
                    <td>{statusBadge(student.completion_status)}</td>
                    <td className="nowrap">{formatHours(student.totalHours)} hrs</td>
                    <td className="nowrap">{student.journals}</td>
                    <td className="nowrap">{student.weeklyReports}</td>
                    <td className="nowrap">{student.pendingSubmissions}</td>
                    <td className="no-print">
                      <div className="actions">
                        <button
                          type="button"
                          className="btn btn-small btn-secondary"
                          onClick={() => setSelectedStudent(student)}
                        >
                          View
                        </button>
                        {student.role === 'student' && student.completion_status !== 'completed' && (
                          <button
                            type="button"
                            className="btn btn-small btn-secondary"
                            onClick={() => handleMarkComplete(student)}
                            disabled={completingId === student.id}
                          >
                            {completingId === student.id ? 'Marking...' : 'Mark Complete'}
                          </button>
                        )}
                        {student.role === 'student' && student.completion_status === 'completed' && (
                          <button
                            type="button"
                            className="btn btn-small btn-danger"
                            onClick={() => handleRevokeComplete(student)}
                            disabled={revokingId === student.id}
                          >
                            {revokingId === student.id ? 'Revoking...' : 'Revoke Completion'}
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

      {selectedStudent && (
        <Modal
          title={`${selectedStudent.full_name} — Student Detail`}
          onClose={() => setSelectedStudent(null)}
          wide
        >
          <div className="detail-grid">
            <div>
              <span>Student ID</span>
              <p>{selectedStudent.student_id}</p>
            </div>
            <div>
              <span>Email</span>
              <p>{selectedStudent.email || '—'}</p>
            </div>
            <div>
              <span>Role</span>
              <p>{ROLE_LABELS[selectedStudent.role] || selectedStudent.role}</p>
            </div>
            <div>
              <span>Course</span>
              <p>{selectedStudent.course || '—'}</p>
            </div>
            <div>
              <span>Year Level</span>
              <p>{selectedStudent.year_level || '—'}</p>
            </div>
            <div>
              <span>School</span>
              <p>{selectedStudent.school_name || '—'}</p>
            </div>
            <div>
              <span>Completion Status</span>
              <p>{statusBadge(selectedStudent.completion_status)}</p>
            </div>
            <div>
              <span>Completed At</span>
              <p>{formatDate(selectedStudent.completion_date)}</p>
            </div>
            <div>
              <span>Authorized By</span>
              <p>{selectedStudent.authorized_by || '—'}</p>
            </div>
            <div>
              <span>Member Since</span>
              <p>{formatDate(selectedStudent.created_at)}</p>
            </div>
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <div className="card-heading">
              <div>
                <span className="panel-kicker">Recent activity</span>
                <h2>Latest records</h2>
              </div>
            </div>
            <div className="detail-grid">
              <div>
                <span>Journal entries</span>
                <p>{selectedStudent.journals}</p>
              </div>
              <div>
                <span>Weekly reports</span>
                <p>{selectedStudent.weeklyReports}</p>
              </div>
              <div>
                <span>Learning reflections</span>
                <p>{selectedStudent.reflections}</p>
              </div>
              <div>
                <span>Photo documentation</span>
                <p>{selectedStudent.photos}</p>
              </div>
              <div>
                <span>Training hours</span>
                <p>{formatHours(selectedStudent.totalHours)} hrs</p>
              </div>
              <div>
                <span>Attendance days</span>
                <p>{selectedStudent.attendanceDays}</p>
              </div>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setSelectedStudent(null)}>
              Close
            </button>
          </div>
        </Modal>
      )}

      {completeTarget && (
        <Modal title={`Mark OJT Complete — ${completeTarget.full_name}`} onClose={() => setCompleteTarget(null)}>
          <p>
            Confirm that {completeTarget.full_name} has met all OJT requirements and authorize
            their completion. This will issue a certificate of completion.
          </p>
          <form onSubmit={(e) => {
            e.preventDefault();
            const formData = {
              authorized_by: e.target.elements.authorized_by.value,
              completion_date: e.target.elements.completion_date.value,
            };
            submitMarkComplete(formData);
          }}>
            <div className="form-grid">
              <label className="field full">
                <span>Authorized By *</span>
                <input
                  name="authorized_by"
                  defaultValue={user?.full_name || ''}
                  required
                  className="form-input"
                />
              </label>
              <label className="field">
                <span>Completion Date</span>
                <input type="date" name="completion_date" defaultValue={todayISO()} required className="form-input" />
              </label>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setCompleteTarget(null)} disabled={completingId === completeTarget?.id}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={completingId === completeTarget?.id}>
                {completingId === completeTarget?.id ? 'Marking...' : 'Mark Complete'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {revokeTarget && (
        <ConfirmDialog
          open={Boolean(revokeTarget)}
          title="Revoke OJT completion?"
          message={`This will revoke the completion status for ${revokeTarget.full_name} and move their OJT back to "In Progress". Their certificate will no longer be valid.`}
          busy={revokingId === revokeTarget.id}
          withReason
          reasonLabel="Reason for revocation"
          onConfirm={submitRevokeComplete}
          onCancel={() => setRevokeTarget(null)}
        />
      )}
    </div>
  );
}
