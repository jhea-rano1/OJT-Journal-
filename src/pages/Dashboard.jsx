import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock3,
  NotebookPen,
  Plus,
  Sparkles,
  Star,
  TrendingUp,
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
        {met ? <CheckCircle2 size={16} strokeWidth={1.75} /> : <Circle size={16} strokeWidth={1.75} />}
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

function StatItem({ icon: Icon, label, value, trend, trendLabel }) {
  return (
    <div className="stat-item">
      <div className="stat-icon">
        <Icon size={20} strokeWidth={1.75} />
      </div>
      <div className="stat-content">
        <strong className="stat-value">{value}</strong>
        <span className="stat-label">{label}</span>
        {trendLabel && <span className="stat-trend-label">{trendLabel}</span>}
      </div>
      {trend !== undefined && trend !== null && (
        <span className={`stat-trend ${trend > 0 ? 'positive' : trend < 0 ? 'negative' : 'neutral'}`}>
          <TrendingUp size={12} strokeWidth={2} />
          {trend > 0 ? `+${trend}%` : trend < 0 ? `${trend}%` : '—'}
        </span>
      )}
    </div>
  );
}

function JournalEntryCard({ journal }) {
  return (
    <article className="journal-card">
      <div className="journal-card-header">
        <time className="journal-date" dateTime={journal.entry_date}>
          {formatDate(journal.entry_date)}
        </time>
        <StatusBadge status={journal.status} size="sm">
          {formatStatus(journal.status)}
        </StatusBadge>
      </div>
      <div className="journal-card-body">
        <h4 className="journal-tasks">{truncate(journal.assigned_tasks, 60)}</h4>
        <p className="journal-activities">{truncate(journal.activities_performed, 100)}</p>
      </div>
      <Link to={`/journal/${journal.id}`} className="journal-card-footer">
        <span>View entry</span>
        <ArrowRight size={14} strokeWidth={2} />
      </Link>
    </article>
  );
}

function AttendanceCard({ record }) {
  return (
    <li className="attendance-card">
      <div className="attendance-date">
        <strong>{formatDate(record.date)}</strong>
        <span>{formatTime(record.time_in)} – {formatTime(record.time_out)}</span>
      </div>
      <div className="attendance-hours">
        <span className="hours-value">{formatHours(record.total_hours)} hrs</span>
      </div>
    </li>
  );
}

function QuickActionCard({ icon: Icon, title, description, href, primary = false }) {
  return (
    <Link to={href} className={`quick-action-card ${primary ? 'primary' : ''}`}>
      <span className="quick-action-icon">
        <Icon size={22} strokeWidth={1.75} />
      </span>
      <div className="quick-action-content">
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
      <ArrowRight size={16} strokeWidth={2} />
    </Link>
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
      <div className="dashboard-error">
        <EmptyState title="Dashboard unavailable" message={error} />
        <button type="button" className="btn btn-primary" onClick={() => setReloadKey((key) => key + 1)}>
          Try Again
        </button>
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
      label: 'Journal Entries',
      value: stats.journalEntries || 0,
      trend: stats.journalEntries ? 12 : 0,
      trendLabel: 'this month',
      icon: NotebookPen,
    },
    {
      label: 'Training Hours',
      value: formatHours(stats.totalHours),
      trend: stats.totalHours ? 8 : 0,
      trendLabel: 'vs last week',
      icon: Clock3,
    },
    {
      label: 'Weekly Reports',
      value: stats.weeklyReports || 0,
      trend: stats.weeklyReports ? 5 : 0,
      trendLabel: 'this term',
      icon: ClipboardList,
    },
    {
      label: 'Attendance Days',
      value: stats.attendanceDays || 0,
      trend: stats.attendanceDays ? 3 : 0,
      trendLabel: 'this month',
      icon: CalendarDays,
    },
  ];

  return (
    <div className="dashboard">
      {/* Hero Section */}
      <section className="dashboard-hero">
        <div className="hero-content">
          <div className="hero-text">
            <span className="kicker">OJT Dashboard</span>
            <h1 className="display-lg">
              {profile ? (
                <>
                  {greeting}, <span>{firstName}.</span>
                </>
              ) : (
                'Welcome to OJT Journal.'
              )}
            </h1>
            <p className="body-lg muted">
              {profile
                ? 'Track your internship progress, document daily activities, and stay on top of requirements.'
                : 'Set up your profile to start tracking training hours, journal entries, and certification requirements.'}
            </p>
            <div className="hero-actions">
              {profile ? (
                completed ? (
                  <Link to="/certificate" className="btn btn-primary">
                    <Award size={16} strokeWidth={1.9} />
                    View Certificate
                  </Link>
                ) : (
                  <>
                    <Link to="/journal" className="btn btn-primary">
                      <Plus size={16} strokeWidth={1.9} />
                      New Journal Entry
                    </Link>
                    <Link to="/weekly" className="btn btn-secondary">
                      Weekly Report
                    </Link>
                  </>
                )
              ) : (
                <Link to="/profile" className="btn btn-primary">
                  <UserRound size={16} strokeWidth={1.9} />
                  Complete Profile
                </Link>
              )}
            </div>
          </div>

          {/* Hero Visual / Profile Card */}
          {profile && (
            <div className="hero-visual">
              <div className="profile-showcase">
                <div className="profile-avatar-large">
                  {(profile?.full_name || 'OJ')
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((word) => word[0])
                    .join('')
                    .toUpperCase()}
                </div>
                <div className="profile-info-showcase">
                  <strong>{profile?.full_name}</strong>
                  <span className="muted">{profile?.course} • {profile?.year_level}</span>
                </div>
                <div className="profile-progress-ring" style={{ '--progress': `${percent}%` }} role="img" aria-label={`OJT Completion ${Math.round(percent)}%`}>
                  <span className="progress-value">{Math.round(percent)}%</span>
                  <span className="progress-label">Complete</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Date Bar */}
        <div className="hero-date-bar">
          <time dateTime={new Date().toISOString().split('T')[0]}>
            <CalendarDays size={16} strokeWidth={1.75} />
            {today}
          </time>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="dashboard-stats" aria-label="Key metrics">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <StatItem
              key={item.label}
              icon={Icon}
              label={item.label}
              value={item.value}
              trend={item.trend}
              trendLabel={item.trendLabel}
            />
          );
        })}
      </section>

      {/* Bento Grid */}
      <div className="dashboard-bento">
        {/* Card 1: Recent Journal Entries (5 columns) */}
        <section className="bento-card bento-card--journal">
          <div className="bento-header">
            <div>
              <span className="kicker">Recent Activity</span>
              <h2 className="heading-md">Journal Entries</h2>
            </div>
            <Link to="/journal" className="link">
              View all
              <ArrowRight size={14} strokeWidth={1.9} />
            </Link>
          </div>

          {data.recentJournals.length === 0 ? (
            <div className="empty-state inline">
              <div className="empty-state-icon">
                <BookOpen size={28} strokeWidth={1.5} />
              </div>
              <h3>No journal entries yet</h3>
              <p>Start documenting your daily activities to build your OJT journal.</p>
              <Link to="/journal" className="btn btn-primary">
                <Plus size={16} strokeWidth={1.9} />
                Create first entry
              </Link>
            </div>
          ) : (
            <div className="journal-list">
              {data.recentJournals.slice(0, 4).map((journal) => (
                <JournalEntryCard key={journal.id} journal={journal} />
              ))}
            </div>
          )}
        </section>

        {/* Card 2: OJT Overview (4 columns) */}
        <section className="bento-card bento-card--overview">
          <div className="bento-header">
            <div>
              <span className="kicker">Training Progress</span>
              <h2 className="heading-md">OJT Overview</h2>
            </div>
          </div>

          <div className="overview-stats">
            <div className="overview-stat">
              <span className="overview-label">Hours Completed</span>
              <strong className="overview-value">{formatHours(progress.completedHours)}</strong>
              <span className="muted overview-detail">of {formatHours(progress.requiredHours)} required</span>
            </div>
            <div className="overview-divider" />
            <div className="overview-stat">
              <span className="overview-label">Journal Entries</span>
              <strong className="overview-value">{requirements?.journalEntries || 0}</strong>
              <span className="muted overview-detail">of {requirements?.requiredJournals || 20} required</span>
            </div>
            <div className="overview-divider" />
            <div className="overview-stat">
              <span className="overview-label">Weekly Reports</span>
              <strong className="overview-value">{requirements?.weeklyReports || 0}</strong>
              <span className="muted overview-detail">of {requirements?.requiredWeeklyReports || 4} required</span>
            </div>
          </div>

          <ProgressBar value={percent} label="Overall OJT completion" size="lg" className="overview-progress" />

          {requirements && (
            <div className="requirements-checklist">
              <h3 className="heading-sm">Certification Checklist</h3>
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
              <Link to="/certificate" className="link">
                Review certificate status
                <ArrowRight size={14} strokeWidth={1.9} />
              </Link>
            </div>
          )}
        </section>

        {/* Card 3: Quick Actions (3 columns) */}
        <section className="bento-card bento-card--actions">
          <div className="bento-header">
            <div>
              <span className="kicker">Quick Access</span>
              <h2 className="heading-md">Common Actions</h2>
            </div>
          </div>
          <div className="quick-actions-grid">
            <QuickActionCard
              icon={NotebookPen}
              title="Daily Journal"
              description="Record today's tasks and learning"
              href="/journal"
              primary
            />
            <QuickActionCard
              icon={ClipboardList}
              title="Weekly Report"
              description="Submit accomplishment report"
              href="/weekly"
            />
            <QuickActionCard
              icon={Sparkles}
              title="Reflections"
              description="Document learning insights"
              href="/reflections"
            />
            <QuickActionCard
              icon={Star}
              title="Evaluations"
              description="View supervisor feedback"
              href="/evaluation"
            />
          </div>
        </section>

        {/* Card 4: Attendance (spans remaining space on desktop) */}
        <section className="bento-card bento-card--attendance">
          <div className="bento-header">
            <div>
              <span className="kicker">Attendance</span>
              <h2 className="heading-md">Daily Time Record</h2>
            </div>
            <Link to="/attendance" className="link">
              View all
              <ArrowRight size={14} strokeWidth={1.9} />
            </Link>
          </div>

          <div className="attendance-summary">
            <div className="attendance-metric">
              <span className="metric-label">Total Hours</span>
              <strong className="metric-value">{formatHours(stats.totalHours)}</strong>
            </div>
            <div className="attendance-metric">
              <span className="metric-label">Days Logged</span>
              <strong className="metric-value">{stats.attendanceDays || 0}</strong>
            </div>
          </div>

          {data.recentAttendance.length === 0 ? (
            <div className="empty-state inline small">
              <div className="empty-state-icon">
                <Clock3 size={24} strokeWidth={1.5} />
              </div>
              <p>No attendance records yet</p>
              <Link to="/attendance" className="btn btn-secondary">
                Log time in
              </Link>
            </div>
          ) : (
            <ul className="attendance-list">
              {data.recentAttendance.slice(0, 5).map((record) => (
                <AttendanceCard key={record.id} record={record} />
              ))}
            </ul>
          )}
        </section>

        {/* Card 5: Reminders */}
        <section className="bento-card bento-card--reminders">
          <div className="bento-header">
            <div>
              <span className="kicker">Reminders</span>
              <h2 className="heading-md">Stay on Track</h2>
            </div>
          </div>
          <ul className="reminders-list">
            <li className="reminder-item">
              <span className="reminder-icon">
                <ClipboardList size={16} strokeWidth={1.75} />
              </span>
              <div className="reminder-content">
                <strong>Submit weekly report</strong>
                <span>Due this Friday</span>
              </div>
            </li>
            <li className="reminder-item">
              <span className="reminder-icon">
                <NotebookPen size={16} strokeWidth={1.75} />
              </span>
              <div className="reminder-content">
                <strong>Daily journal entry</strong>
                <span>Add today's activities</span>
              </div>
            </li>
            <li className="reminder-item">
              <span className="reminder-icon">
                <Sparkles size={16} strokeWidth={1.75} />
              </span>
              <div className="reminder-content">
                <strong>Write reflection</strong>
                <span>Weekly learning reflection</span>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}