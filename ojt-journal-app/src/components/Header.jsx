import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronDown, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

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

const sections = {
  '/': 'Overview',
  '/profile': 'Workspace',
  '/company': 'Workspace',
  '/supervisor': 'Workspace',
  '/journal': 'OJT Records',
  '/attendance': 'OJT Records',
  '/weekly': 'OJT Records',
  '/reflections': 'OJT Records',
  '/photos': 'OJT Records',
  '/evaluation': 'Assessment',
  '/reports': 'Assessment',
  '/certificate': 'Assessment',
  '/corrections': 'Assessment',
};

export default function Header({ onMenu }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const accountRef = useRef(null);
  const title = titles[location.pathname] || 'OJT Journal';
  const section = sections[location.pathname] || 'Workspace';
  const today = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  useEffect(() => {
    function handlePointerDown(event) {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  useEffect(() => {
    setAccountOpen(false);
  }, [location.pathname]);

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

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="menu-button" onClick={onMenu} aria-label="Open navigation">
          <Menu size={20} strokeWidth={1.8} />
        </button>
        <div className="topbar-title">
          <span className="topbar-breadcrumb">OJT Journal / {section}</span>
          <strong>{title}</strong>
        </div>
      </div>

      <div className="topbar-right">
        <span className="header-date">
          <CalendarDays size={14} strokeWidth={1.8} />
          {today}
        </span>

        <ThemeToggle className="header-theme-toggle" />

        <div className="topbar-account" ref={accountRef}>
          <button
            type="button"
            className={`account-chip ${accountOpen ? 'is-open' : ''}`}
            onClick={() => setAccountOpen((current) => !current)}
            aria-expanded={accountOpen}
            aria-haspopup="menu"
          >
            <span className="account-avatar">{initials}</span>
            <span className="account-copy">
              <strong>{user?.full_name || 'Student Account'}</strong>
              <span>{roleLabel}</span>
            </span>
            <ChevronDown size={14} className="account-chevron" />
          </button>

          {accountOpen && (
            <div className="account-menu" role="menu">
              <div className="account-menu-header">
                <strong>{user?.full_name || 'Student Account'}</strong>
                <span>{user?.email || 'Student account'}</span>
              </div>
              <button
                type="button"
                className="account-menu-item"
                onClick={handleLogout}
                disabled={loggingOut}
                role="menuitem"
              >
                <LogOut size={15} strokeWidth={1.8} />
                {loggingOut ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
