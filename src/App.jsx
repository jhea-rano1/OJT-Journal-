import { useState, useRef, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import FloatingSidebar from './components/FloatingSidebar';
import FloatingHeader from './components/FloatingHeader';
import BottomNavigation from './components/BottomNavigation';
import Dashboard from './pages/Dashboard';
import StudentProfile from './pages/StudentProfile';
import CompanyInfo from './pages/CompanyInfo';
import Supervisor from './pages/Supervisor';
import DailyJournal from './pages/DailyJournal';
import Attendance from './pages/Attendance';
import WeeklyReport from './pages/WeeklyReport';
import LearningReflections from './pages/LearningReflections';
import PhotoDocumentation from './pages/PhotoDocumentation';
import SupervisorEvaluation from './pages/SupervisorEvaluation';
import Reports from './pages/Reports';
import Certificate from './pages/Certificate';
import CorrectionRequests from './pages/CorrectionRequests';
import AdminDashboard from './pages/AdminDashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import { useAuth } from './context/AuthContext';

function getStoredSidebarState() {
  try {
    return {
      expanded: window.localStorage.getItem('ojt-sidebar-expanded') === 'true',
      pinned: window.localStorage.getItem('ojt-sidebar-pinned') === 'true',
    };
  } catch (error) {
    return { expanded: false, pinned: false };
  }
}

export default function App() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [sidebarState, setSidebarState] = useState(getStoredSidebarState);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function setSidebarPinned(pinned) {
    setSidebarState((prev) => {
      const next = { ...prev, pinned };
      try {
        window.localStorage.setItem('ojt-sidebar-pinned', String(next.pinned));
      } catch (error) {
        // ignore
      }
      return next;
    });
  }

  function openMobileSidebar() {
    setSidebarMobileOpen(true);
  }

  function closeMobileSidebar() {
    setSidebarMobileOpen(false);
  }

  function toggleDropdown() {
    setDropdownOpen((prev) => !prev);
  }

  function closeDropdown() {
    setDropdownOpen(false);
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" aria-hidden="true" />
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/logout" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  if (location.pathname === '/login' || location.pathname === '/register') {
    const requestedPath = location.state?.from;
    const destination =
      requestedPath && !['/login', '/register'].includes(requestedPath)
        ? requestedPath
        : '/';
    return <Navigate to={destination} replace />;
  }

  const isDashboard = location.pathname === '/' || location.pathname === '/dashboard';

  return (
    <div className={`app-shell ${sidebarState.expanded ? 'sidebar-expanded' : ''} ${sidebarState.pinned ? 'sidebar-pinned' : ''}`}>
      {/* Floating Vertical Sidebar */}
      <FloatingSidebar
        isPinned={sidebarState.pinned}
        onPinChange={setSidebarPinned}
        mobileOpen={sidebarMobileOpen}
        onNavigate={closeMobileSidebar}
        currentPath={location.pathname}
      />

      {/* Mobile Sidebar Overlay */}
      {sidebarMobileOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={closeMobileSidebar}
        />
      )}

      {/* Main Content Area */}
      <div className="main-wrapper">
        {/* Floating Top Header */}
        <FloatingHeader
          onMenu={openMobileSidebar}
          currentPath={location.pathname}
          isDashboard={isDashboard}
          dropdownOpen={dropdownOpen}
          onDropdownToggle={toggleDropdown}
          onDropdownClose={closeDropdown}
          dropdownRef={dropdownRef}
        />

        {/* Page Content */}
        <main className="main-content">
          <div className="content-container">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/dashboard" element={<Navigate to="/" replace />} />
              <Route path="/profile" element={<StudentProfile />} />
              <Route path="/company" element={<CompanyInfo />} />
              <Route path="/supervisor" element={<Supervisor />} />
              <Route path="/journal" element={<DailyJournal />} />
              <Route path="/attendance" element={<Attendance />} />
              <Route path="/weekly" element={<WeeklyReport />} />
              <Route path="/reflections" element={<LearningReflections />} />
              <Route path="/photos" element={<PhotoDocumentation />} />
              <Route path="/evaluation" element={<SupervisorEvaluation />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/certificate" element={<Certificate />} />
              <Route path="/corrections" element={<CorrectionRequests />} />
              <Route
                path="/admin"
                element={
                  user?.role === 'admin' ? (
                    <AdminDashboard />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>

      {/* Bottom Navigation (Mobile) */}
      <BottomNavigation currentPath={location.pathname} />

    </div>
  );
}