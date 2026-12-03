import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { api } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loader, { EmptyState } from '../components/Loader';
import ProgressBar from '../components/ProgressBar';
import { formatDate, formatHours } from '../utils/format';

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [filters, setFilters] = useState({ from: '', to: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get('/reports/summary', filters)
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setSummary(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters]);

  function updateFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  const totals = summary?.totals;
  const progress = summary?.progress;
  const attendanceChartData = (summary?.attendanceSummary?.records || []).slice(0, 10).reverse();
  const maxChartHours = Math.max(
    ...attendanceChartData.map((record) => Number(record.total_hours) || 0),
    1
  );

  return (
    <div>
      <PageHeader
        title="Reports and Summary"
        subtitle="A consolidated view of journal, attendance, weekly, reflection, and progress records."
      >
        <button type="button" className="btn btn-primary no-print" onClick={() => window.print()}>
          <Printer size={16} strokeWidth={1.8} />
          Print report
        </button>
      </PageHeader>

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
          Clear Filters
        </button>
      </div>

      {loading ? (
        <Loader label="Building report summary..." />
      ) : error ? (
        <div className="card"><EmptyState title="Unable to generate report" message={error} /></div>
      ) : summary ? (
        <div className="print-area">
          <div className="report-heading">
            <div>
              <span className="eyebrow">OJT Journal Management System</span>
              <h2>On-the-Job Training Summary Report</h2>
              <p>
                {summary.profile.full_name} ({summary.profile.student_id}) - {summary.profile.course || 'Course not set'}
              </p>
              <p>
                {summary.profile.school_name || 'School not set'} | OJT Period: {formatDate(summary.profile.ojt_start_date)} to {formatDate(summary.profile.ojt_end_date)}
              </p>
            </div>
            <div className="report-range">
              <span>Report Range</span>
              <strong>{summary.range.from ? formatDate(summary.range.from) : 'Beginning'} to {summary.range.to ? formatDate(summary.range.to) : 'Present'}</strong>
              <small>Generated {formatDate(new Date().toISOString().slice(0, 10))}</small>
            </div>
          </div>

          <section className="summary-row report-summary">
            <div className="summary-card"><span>Journal Entries</span><strong>{totals.journalEntries}</strong></div>
            <div className="summary-card"><span>Training Hours</span><strong>{formatHours(totals.trainingHours)}</strong></div>
            <div className="summary-card"><span>Attendance Days</span><strong>{totals.attendanceDays}</strong></div>
            <div className="summary-card"><span>Weekly Reports</span><strong>{totals.weeklyReports}</strong></div>
            <div className="summary-card"><span>Reflections</span><strong>{totals.reflections}</strong></div>
            <div className="summary-card"><span>Photos</span><strong>{totals.photos}</strong></div>
            <div className="summary-card"><span>Evaluations</span><strong>{totals.evaluations}</strong></div>
          </section>

          <section className="card">
            <div className="card-heading">
              <div>
                <h2>OJT Progress Summary</h2>
                <p>Overall completion against the requirements in the student profile.</p>
              </div>
              <span className="progress-value">
                {progress.requiredHours ? Math.min(100, Math.round((progress.completedHours / progress.requiredHours) * 1000) / 10) : 0}%
              </span>
            </div>
            <ProgressBar
              value={progress.requiredHours ? (progress.completedHours / progress.requiredHours) * 100 : 0}
              label="OJT progress"
            />
            <dl className="detail-grid">
              <div><dt>Hours Rendered</dt><dd>{formatHours(progress.completedHours)} / {formatHours(progress.requiredHours)}</dd></div>
              <div><dt>Remaining Hours</dt><dd>{formatHours(progress.remainingHours)}</dd></div>
              <div><dt>Journal Requirement</dt><dd>{progress.journalEntries} / {progress.requiredJournals}</dd></div>
              <div><dt>Weekly Report Requirement</dt><dd>{progress.weeklyReports} / {progress.requiredWeeklyReports}</dd></div>
              <div><dt>Completion Status</dt><dd>{progress.completionStatus === 'completed' ? 'Completed and authorized' : 'In progress'}</dd></div>
              <div><dt>Completion Date</dt><dd>{formatDate(progress.completionDate)}</dd></div>
            </dl>
          </section>

          {attendanceChartData.length > 0 && (
            <section className="card hours-chart-card">
              <div className="card-heading">
                <div>
                  <span className="panel-kicker">Attendance overview</span>
                  <h2>Daily hours rendered</h2>
                  <p>Latest {attendanceChartData.length} attendance records in the selected period.</p>
                </div>
              </div>
              <div className="hours-chart">
                {attendanceChartData.map((record) => {
                  const hours = Number(record.total_hours) || 0;
                  const label = new Date(`${record.date}T00:00:00`).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  });
                  return (
                    <div className="hours-chart-column" key={record.id}>
                      <span className="hours-chart-value">{formatHours(hours)}</span>
                      <div className="hours-chart-track" title={`${formatDate(record.date)}: ${formatHours(hours)} hours`}>
                        <span style={{ height: `${Math.max((hours / maxChartHours) * 100, 4)}%` }} />
                      </div>
                      <span className="hours-chart-label">{label}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="card">
            <div className="card-heading">
              <div>
                <h2>Attendance Summary</h2>
                <p>{summary.attendanceSummary.days} day(s) recorded in this range.</p>
              </div>
            </div>
            <dl className="detail-grid">
              <div><dt>Total Hours</dt><dd>{formatHours(summary.attendanceSummary.totalHours)}</dd></div>
              <div><dt>First Record</dt><dd>{formatDate(summary.attendanceSummary.firstDate)}</dd></div>
              <div><dt>Last Record</dt><dd>{formatDate(summary.attendanceSummary.lastDate)}</dd></div>
            </dl>
            {summary.attendanceSummary.records.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Date</th><th>Time In</th><th>Time Out</th><th>Hours</th></tr>
                  </thead>
                  <tbody>
                    {summary.attendanceSummary.records.map((record) => (
                      <tr key={record.id}>
                        <td>{formatDate(record.date)}</td>
                        <td>{record.time_in}</td>
                        <td>{record.time_out}</td>
                        <td>{formatHours(record.total_hours)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-heading">
              <div>
                <h2>Daily Activity Summary</h2>
                <p>Journal activities recorded in this range.</p>
              </div>
            </div>
            {summary.dailyActivities.length === 0 ? (
              <EmptyState title="No daily activities in this range" message="Adjust the date filters or add journal entries." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Date</th><th>Assigned Tasks</th><th>Activities Performed</th><th>Skills Learned</th></tr>
                  </thead>
                  <tbody>
                    {summary.dailyActivities.map((activity) => (
                      <tr key={activity.id}>
                        <td>{formatDate(activity.entry_date)}</td>
                        <td>{activity.assigned_tasks || '—'}</td>
                        <td>{activity.activities_performed || '—'}</td>
                        <td>{activity.skills_learned || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-heading">
              <div>
                <h2>Weekly Accomplishment Summary</h2>
                <p>Saved weekly reports in this range.</p>
              </div>
            </div>
            {summary.weeklySummary.length === 0 ? (
              <EmptyState title="No weekly reports in this range" message="Adjust the date filters or add a weekly report." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Week</th><th>Period</th><th>Tasks Completed</th><th>Skills Acquired</th></tr>
                  </thead>
                  <tbody>
                    {summary.weeklySummary.map((report) => (
                      <tr key={report.id}>
                        <td>Week {report.week_number}</td>
                        <td>{formatDate(report.start_date)} - {formatDate(report.end_date)}</td>
                        <td>{report.tasks_completed || '—'}</td>
                        <td>{report.skills_acquired || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-heading">
              <div>
                <h2>Learning Experiences Summary</h2>
                <p>Personal reflections recorded in this range.</p>
              </div>
            </div>
            {summary.reflectionsSummary.length === 0 ? (
              <EmptyState title="No learning reflections in this range" message="Add a reflection to include it in this report." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Date</th><th>New Skills</th><th>Knowledge Gained</th><th>Personal Reflection</th></tr>
                  </thead>
                  <tbody>
                    {summary.reflectionsSummary.map((reflection) => (
                      <tr key={reflection.id}>
                        <td>{formatDate(reflection.date)}</td>
                        <td>{reflection.new_skills || '—'}</td>
                        <td>{reflection.knowledge_gained || '—'}</td>
                        <td>{reflection.personal_reflection || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-heading">
              <div>
                <h2>Supervisor Evaluation Summary</h2>
                <p>All saved evaluation results.</p>
              </div>
            </div>
            {summary.evaluationsSummary.length === 0 ? (
              <EmptyState title="No evaluations recorded" message="Add a supervisor evaluation to include it in this report." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Date</th><th>Overall Rating</th><th>Comments</th></tr>
                  </thead>
                  <tbody>
                    {summary.evaluationsSummary.map((evaluation) => (
                      <tr key={evaluation.id}>
                        <td>{formatDate(evaluation.evaluation_date)}</td>
                        <td>{Number(evaluation.overall_rating).toFixed(2)} / 5</td>
                        <td>{evaluation.supervisor_comments || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="report-signatures">
            <div>
              <span />
              <strong>Student Signature</strong>
              <small>{summary.profile.full_name}</small>
            </div>
            <div>
              <span />
              <strong>Supervisor Signature</strong>
              <small>Company Supervisor</small>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
