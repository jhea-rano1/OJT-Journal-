import { useLocation } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../context/AuthContext';

const titles = {
  '/': 'Dashboard',
  '/profile': 'Student Profile',
  '/company': 'Company Information',
  '/supervisor': 'Supervisor Information',
  '/journal': 'Daily Journal',
  '/attendance': 'Attendance / Daily Time Record',
  '/weekly': 'Weekly Accomplishment Report',
  '/reflections': 'Learning Experiences and Reflections',
  '/photos': 'Photo Documentation',
  '/evaluation': 'Supervisor Evaluation',
  '/reports': 'Reports and Summary',
  '/certificate': 'OJT Completion Certificate',
  '/corrections': 'Correction Requests',
};

export default function Header({ onMenu }) {
  const location = useLocation();
  const { user } = useAuth();
  const today = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const initials = (user?.full_name || 'OJT')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
    : 'Student';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="menu-button"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <svg
            width={24}
            height={24}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path d="M3 6h18" />
            <path d="M19 6l-2 2L7 19l4 4L21 7" />
          </svg>
        </button>
        <div className="topbar-title">
          <span className="topbar-breadcrumb">OJT Journal</span>
          <strong>{titles[location.pathname] || 'OJT Journal'}</strong>
        </div>
      </div>

      <div className="topbar-right">
        <span className="header-date">
          <svg
            width={14}
            height={14}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 9 9 0 0 1 21 12.79z" />
            <path d="M12 2L15 5l3 3" />
          </svg>
          {today}
        </span>

        <ThemeToggle className="header-theme-toggle" />

        <div className="topbar-account">
          <span className="account-avatar">
            {initials}
          </span>
          <span className="account-copy">
            <strong>{user?.full_name || 'Student Account'}</strong>
            <span>{roleLabel}</span>
          </span>
        </div>
      </div>
    </header>
  );
}