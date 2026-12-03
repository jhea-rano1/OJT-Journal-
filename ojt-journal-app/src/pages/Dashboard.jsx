import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock3,
  NotebookPen,
  Plus,
  UserRound,
} from 'lucide-react';
import { api } from '../services/api';
import Loader, { EmptyState } from '../components/Loader';
import StatusBadge from '../components/StatusBadge';
import ProgressBar from '../components/ProgressBar';
import { formatStatus } from '../utils/recordStatus';
import { formatDate, formatHours, formatTime, truncate } from '../utils/format';

function PendingRequirement({ label, met, detail }) {
  return (
    <li className={`checklist-row ${met ? 'is-met' : ''}`}>
      <span className="checklist-icon">
        {met ? <CheckCircle2 size={17} strokeWidth={1.8} /> : <Circle size={17} strokeWidth={1.8} />}
      </span>
      <div className="checklist-copy">
        <strong>{label}</strong>
        <span>{detail}</span>
      </div>
      <StatusBadge status={met ? 'completed' : 'pending'}>
        {met ? 'Complete' : 'Pending'}
      </StatusBadge>
    </li>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get('/dashboard')
      .then((result) => {
        if (active) setData(result);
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
  }, [reloadKey]);

  if (loading) return <Loader label="Loading dashboard..." />;

  if (error) {
    return (
      <div className="panel">
        <EmptyState title="Dashboard unavailable" message={error} />
        <div className="center-actions">
          <button type="button" className="btn btn-primary" onClick={() => setReloadKey((key) => key + 1)}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const profile = data?.profile;
  const stats = data?.stats || {};
  const progress = data?.progress || {};
  const requirements = data?.requirements;
  const completion = data?.completion || {};
  const percent = Math.min(Number(progress.percent) || 0, 100);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = profile?.full_name?.split(' ')[0];
  const completed = completion.status === 'completed';
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const statItems = [
    {
      label: 'Journal entries',
      value: stats.journalEntries || 0,
      meta: `${stats.completedActivities || 0} activities documented`,
      icon: NotebookPen,
    },
    {
      label: 'Training hours',
      value: formatHours(stats.totalHours),
      meta: `${stats.attendanceDays || 0} attendance days`,
      icon: Clock3,
    },
    {
      label: 'Weekly reports',
      value: stats.weeklyReports || 0,
      meta: `${stats.reflections || 0} learning reflections`,
      icon: ClipboardList,
    },
    {
      label: 'Attendance days',
      value: stats.attendanceDays || 0,
      meta: `${stats.photos || 0} photos documented`,
      icon: CalendarDays,
    },
  ];

  return (
    <div className="dashboard">
      <header className="dashboard-intro">
        <div className="dashboard-intro-copy">
          <span className="section-kicker">OJT Overview</span>
          <h1 className="dashboard-greeting">
            {profile ? (
              <>
                {greeting}, <span>{firstName}.</span>
              </>
            ) : (
              'Welcome to OJT Journal.'
            )}
          </h1>
          <p>
            {profile
              ? 'Here is a clear view of your internship progress, recent records, and requirements still to complete.'
              : 'Set up your student profile to begin tracking training hours, journal entries, and certification requirements.'}
          </p>
        </div>
        <div className="dashboard-intro-side">
          <span className="date-label">
            <CalendarDays size={15} strokeWidth={1.8} />
            {today}
          </span>
            {profile ? (
              completed ? (
                <Link to="/certificate" className="btn btn-primary">
                  <Award size={16} strokeWidth={1.9} />
                  View certificate
                </Link>
              ) : (
                <Link to="/journal" className="btn btn-primary">
                  <Plus size={16} strokeWidth={1.9} />
                  Add journal entry
                </Link>
              )
            ) : (
              <Link to="/profile" className="btn btn-primary">
                <UserRound size={16} strokeWidth={1.9} />
                Set up profile
              </Link>
            )}
        </div>
      </header>

      <section className="progress-panel">
        <div className="progress-main">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">Training progress</span>
              <h2>OJT completion</h2>
            </div>
            <StatusBadge status={completed ? 'completed' : 'in progress'}>
              {completed ? 'Completed' : 'In progress'}
            </StatusBadge>
          </div>

          <div className="progress-figure">
            <strong>{percent}%</strong>
            <span>
              {formatHours(progress.completedHours)} of {formatHours(progress.requiredHours)} required hours
            </span>
          </div>

          <ProgressBar value={percent} label="OJT completion progress" />

          <div className="progress-meta">
            <div>
              <span>Completed</span>
              <strong>{formatHours(progress.completedHours)} hrs</strong>
            </div>
            <div>
              <span>Required</span>
              <strong>{formatHours(progress.requiredHours)} hrs</strong>
            </div>
            <div>
              <span>Remaining</span>
              <strong>{formatHours(progress.remainingHours)} hrs</strong>
            </div>
          </div>
        </div>

        <aside className="requirements-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">
                {requirements?.allMet ? 'Certification requirements' : 'Pending requirements'}
              </span>
              <h2>Certification checklist</h2>
            </div>
          </div>

          {requirements ? (
            <ul className="checklist">
              <PendingRequirement
                label="Training hours"
                met={requirements.hoursMet}
                detail={`${formatHours(progress.completedHours)} of ${formatHours(progress.requiredHours)} hours`}
              />
              <PendingRequirement
                label="Journal entries"
                met={requirements.journalsMet}
                detail={`${requirements.journalEntries} of ${requirements.requiredJournals} entries`}
              />
              <PendingRequirement
                label="Weekly reports"
                met={requirements.weeklyReportsMet}
                detail={`${requirements.weeklyReports} of ${requirements.requiredWeeklyReports} reports`}
              />
            </ul>
          ) : (
            <p className="muted">Complete your student profile to see certification requirements.</p>
          )}

          <Link to="/certificate" className="text-link">
            Review certificate status
            <ArrowRight size={14} strokeWidth={1.9} />
          </Link>
        </aside>
      </section>

      <section className="stat-strip" aria-label="OJT statistics">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <div className="stat-strip-item" key={item.label}>
              <span className="stat-strip-icon">
                <Icon size={18} strokeWidth={1.8} />
              </span>
              <div>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
                <small>{item.meta}</small>
              </div>
            </div>
          );
        })}
      </section>

      <div className="dashboard-columns">
        <section className="panel recent-journal-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">Recent activity</span>
              <h2>Journal entries</h2>
            </div>
            <Link to="/journal" className="text-link">
              View all
              <ArrowRight size={14} strokeWidth={1.9} />
            </Link>
          </div>

          {data.recentJournals.length === 0 ? (
            <EmptyState title="No journal entries yet" message="Record your daily activities to begin your OJT journal." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Assigned tasks</th>
                    <th>Activities performed</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentJournals.map((journal) => (
                    <tr key={journal.id}>
                      <td>{formatDate(journal.entry_date)}</td>
                      <td>{truncate(journal.assigned_tasks, 38)}</td>
                      <td>{truncate(journal.activities_performed, 46)}</td>
                      <td><StatusBadge status={journal.status}>{formatStatus(journal.status)}</StatusBadge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel attendance-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">Attendance overview</span>
              <h2>Daily time record</h2>
            </div>
            <Link to="/attendance" className="text-link">
              View all
              <ArrowRight size={14} strokeWidth={1.9} />
            </Link>
          </div>

          <div className="attendance-metrics">
            <div>
              <span>Hours rendered</span>
              <strong>{formatHours(stats.totalHours)}</strong>
            </div>
            <div>
              <span>Days logged</span>
              <strong>{stats.attendanceDays || 0}</strong>
            </div>
          </div>

          {data.recentAttendance.length === 0 ? (
            <EmptyState title="No attendance records" message="Record your time in and out to build your DTR." />
          ) : (
            <ul className="mini-record-list">
              {data.recentAttendance.slice(0, 4).map((record) => (
                <li key={record.id}>
                  <div>
                    <strong>{formatDate(record.date)}</strong>
                    <span>
                      {formatTime(record.time_in)} - {formatTime(record.time_out)}
                    </span>
                  </div>
                  <strong className="mini-hours">{formatHours(record.total_hours)} hrs</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
