import { Link } from 'react-router-dom';
import { Award, BookOpen, Clock3, NotebookPen } from 'lucide-react';
import ThemeToggle from '../ThemeToggle';

export default function AuthShell({ children, wide = false }) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Link to="/login" className="auth-brand">
          <span className="auth-brand-mark">
            <BookOpen size={20} strokeWidth={1.8} />
          </span>
          <span>
            <strong>OJT JOURNAL</strong>
            <small>Internship Management Portal</small>
          </span>
        </Link>

        <div className="auth-aside-copy">
          <span className="auth-kicker">Student internship workspace</span>
          <h1>A thoughtful record of your OJT journey.</h1>
          <p>
            Keep your daily journal, attendance, reflections, and completion requirements together in one
            organized academic workspace.
          </p>
        </div>

        <ul className="auth-feature-list">
          <li>
            <NotebookPen size={16} strokeWidth={1.8} />
            Document daily tasks and learning
          </li>
          <li>
            <Clock3 size={16} strokeWidth={1.8} />
            Track attendance and rendered hours
          </li>
          <li>
            <Award size={16} strokeWidth={1.8} />
            Prepare for OJT completion
          </li>
        </ul>

        <span className="auth-aside-footer">Academic Year 2026 / Student Portal</span>
      </aside>

      <main className="auth-main">
        <div className={`auth-card ${wide ? 'auth-card-wide' : ''}`}>
          <div className="auth-card-utility">
            <div className="auth-mobile-brand">
              <span className="auth-brand-mark">
                <BookOpen size={18} strokeWidth={1.8} />
              </span>
              <span>
                <strong>OJT JOURNAL</strong>
                <small>Internship Management Portal</small>
              </span>
            </div>
            <ThemeToggle className="auth-theme-toggle" />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
