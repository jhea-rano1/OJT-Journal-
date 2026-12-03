import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  Sparkles,
  UserRound,
  Shield,
  Pin,
  PinOff,
  Clock3,
  Star,
  Building2,
  BriefcaseBusiness,
  Camera,
  FileText,
  Award,
  MessageSquareWarning,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navigation = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/attendance', label: 'Attendance / DTR', icon: Clock3 },
  { to: '/journal', label: 'Daily Journal', icon: BookOpen },
  { to: '/weekly', label: 'Weekly Report', icon: ClipboardList },
  { to: '/reflections', label: 'Learning Reflections', icon: Sparkles },
  { to: '/photos', label: 'Photo Documentation', icon: Camera },
  { to: '/evaluation', label: 'Supervisor Evaluation', icon: Star },
  { to: '/profile', label: 'Student Profile', icon: UserRound },
  { to: '/company', label: 'Company Information', icon: Building2 },
  { to: '/supervisor', label: 'Supervisor Information', icon: BriefcaseBusiness },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/certificate', label: 'Certificate', icon: Award },
  { to: '/corrections', label: 'Correction Requests', icon: MessageSquareWarning },
];

const adminNavigation = [
  { to: '/admin', label: 'Admin', icon: Shield },
];

export default function FloatingSidebar({
  isPinned,
  onPinChange,
  mobileOpen,
  onNavigate,
  currentPath,
}) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const navItems = [...navigation, ...(isAdmin ? adminNavigation : [])];

  return (
    <aside
      className={`floating-sidebar expanded pinned ${mobileOpen ? 'mobile-open' : ''}`}
      aria-label="Main navigation"
    >
      <div className="sidebar-inner">
        {/* Brand / Logo */}
        <div className="sidebar-brand">
          <NavLink to="/" className="brand-link" aria-label="OJT Journal Home">
            <span className="brand-icon">
              <BookOpen size={20} strokeWidth={1.75} />
            </span>
            <span className="brand-text">
              <strong>OJT JOURNAL</strong>
              <small>Internship Portal</small>
            </span>
          </NavLink>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          <ul className="nav-list">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.end
                ? currentPath === item.to
                : currentPath.startsWith(item.to);
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive: active }) =>
                      `nav-item ${active ? 'active' : ''}`
                    }
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="nav-icon-wrapper">
                      <Icon size={18} strokeWidth={1.75} />
                      {isActive && <span className="active-indicator" aria-hidden="true" />}
                    </span>
                    <span className="nav-label">{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">
              {(user?.full_name || 'OJT')
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((word) => word[0])
                .join('')
                .toUpperCase()}
            </div>
            <div className="user-details">
              <strong>{user?.full_name || 'Student'}</strong>
              <span>{user?.role || 'Student'}</span>
            </div>
          </div>

          {/* Pin/Unpin Toggle */}
          <div className="sidebar-pin-group">
            <button
              type="button"
              className={`sidebar-pin ${isPinned ? 'pinned' : ''}`}
              onClick={() => onPinChange(!isPinned)}
              aria-label={isPinned ? 'Unpin sidebar' : 'Pin sidebar'}
              aria-pressed={isPinned}
            >
              {isPinned ? <PinOff size={18} strokeWidth={1.75} /> : <Pin size={18} strokeWidth={1.75} />}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}