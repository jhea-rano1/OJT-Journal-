import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  UserRound,
  Building2,
  BriefcaseBusiness,
  NotebookPen,
  Clock3,
  ClipboardList,
  Sparkles,
  Image,
  Star,
  BarChart3,
  Award,
  MessageSquare,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navigation = [
  {
    title: 'Workspace',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/profile', label: 'Student Profile', icon: UserRound },
      { to: '/company', label: 'Company Information', icon: Building2 },
      { to: '/supervisor', label: 'Supervisor Information', icon: BriefcaseBusiness },
    ],
  },
  {
    title: 'OJT Records',
    items: [
      { to: '/journal', label: 'Daily Journal', icon: NotebookPen },
      { to: '/attendance', label: 'Attendance / DTR', icon: Clock3 },
      { to: '/weekly', label: 'Weekly Accomplishment Reports', icon: ClipboardList },
      { to: '/reflections', label: 'Learning Reflections', icon: Sparkles },
      { to: '/photos', label: 'Photo Documentation', icon: Image },
    ],
  },
  {
    title: 'Assessment',
    items: [
      { to: '/evaluation', label: 'Supervisor Evaluation', icon: Star },
      { to: '/reports', label: 'Reports and Summary', icon: BarChart3 },
      { to: '/corrections', label: 'Correction Requests', icon: MessageSquare },
      { to: '/certificate', label: 'OJT Completion Certificate', icon: Award },
    ],
  },
];

export default function Sidebar({ open, collapsed, onNavigate, onToggleCollapse }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const sections = [
    ...navigation,
    ...(isAdmin
      ? [
          {
            title: 'Administration',
            items: [
              { to: '/admin', label: 'Admin Dashboard', icon: Shield },
            ],
          },
        ]
      : []),
  ];
  return (
    <aside className={`sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
      <div className="brand">
        <span className="brand-icon">
          <BookOpen size={19} strokeWidth={1.8} />
        </span>
        <div className="brand-copy">
          <strong>OJT JOURNAL</strong>
          <span>Internship Management Portal</span>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {sections.map((section) => (
          <div className="sidebar-section" key={section.title}>
            <span className="sidebar-section-title">{section.title}</span>
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  aria-label={item.label}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <span className="nav-icon">
                    <Icon size={17} strokeWidth={1.8} />
                  </span>
                  <span className="nav-label">{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-meta">
          <span>Academic Year 2026</span>
          <strong>Student Internship</strong>
        </div>
        <button
          type="button"
          className="sidebar-collapse"
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <PanelLeftOpen size={17} strokeWidth={1.8} />
          ) : (
            <>
              <PanelLeftClose size={17} strokeWidth={1.8} />
              <span>Collapse sidebar</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
