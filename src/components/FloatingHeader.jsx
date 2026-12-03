import { NavLink } from 'react-router-dom';
import { Menu, ArrowRight, LogOut, UserRound, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const pageTitles = {
  '/': 'Dashboard',
  '/journal': 'Daily Journal',
  '/weekly': 'Weekly Report',
  '/reflections': 'Reflections',
  '/attendance': 'Attendance',
  '/profile': 'Profile',
  '/company': 'Company Information',
  '/supervisor': 'Supervisor Information',
  '/photos': 'Photo Documentation',
  '/evaluation': 'Evaluations',
  '/reports': 'Reports',
  '/certificate': 'Certificate',
  '/corrections': 'Corrections',
  '/admin': 'Admin Dashboard',
};

export default function FloatingHeader({ onMenu, currentPath, isDashboard }) {
  const { user, logout } = useAuth();

  const initials = (user?.full_name || 'OJ')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  const pageTitle = pageTitles[currentPath] || 'OJT Journal';

  async function handleLogout() {
    await logout();
  }

  return (
    <header className="floating-header">
      <div className="header-inner">
        {/* Left: Brand & Page Title */}
        <div className="header-left">
          <button
            type="button"
            className="menu-trigger"
            onClick={onMenu}
            aria-label="Open navigation"
            aria-expanded="false"
          >
            <Menu size={20} strokeWidth={1.75} />
          </button>
          <NavLink to="/" className="header-brand" aria-label="OJT Journal Home">
            <span className="brand-mark">
              <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </span>
            <span className="brand-text">
              <strong>OJT Journal</strong>
            </span>
          </NavLink>
          <span className="page-title">{pageTitle}</span>
        </div>

        {/* Right: User Actions */}
        <div className="header-right">
          {/* Primary Action Button - only on dashboard */}
          {isDashboard && (
            <NavLink to="/journal" className="btn btn-primary header-action-btn">
              <span>New Entry</span>
              <ArrowRight size={16} strokeWidth={2} />
            </NavLink>
          )}

          {/* User Menu */}
          <div className="user-menu">
            <button
              type="button"
              className="user-avatar-btn"
              aria-label="User menu"
              aria-expanded="false"
              aria-haspopup="true"
            >
              <span className="avatar">{initials}</span>
            </button>
            <div className="user-dropdown" role="menu">
              <NavLink to="/profile" className="dropdown-item" role="menuitem">
                <UserRound size={16} strokeWidth={1.75} />
                <span>Profile</span>
              </NavLink>
              <NavLink to="/profile" className="dropdown-item" role="menuitem">
                <Settings size={16} strokeWidth={1.75} />
                <span>Settings</span>
              </NavLink>
              <div className="dropdown-divider" />
              <button
                type="button"
                className="dropdown-item dropdown-item--danger"
                role="menuitem"
                onClick={handleLogout}
              >
                <LogOut size={16} strokeWidth={1.75} />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}