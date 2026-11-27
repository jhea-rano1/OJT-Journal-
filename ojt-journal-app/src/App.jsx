import { useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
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
    return window.localStorage.getItem('ojt-sidebar-collapsed') === 'true';
  } catch (error) {
    return false;
  }
}

export default function App() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(getStoredSidebarState);

  function toggleSidebar() {
    setSidebarCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem('ojt-sidebar-collapsed', String(next));
      } catch (error) {
        return next;
      }
      return next;
    });
  }

  if (loading) {
    return (
      <div className="auth-loading">
        <span className="spinner" aria-hidden="true" />
        <span>Checking your session...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="*"
          element={
            <Navigate
              to="/login"
              replace
              state={{ from: location.pathname === '/login' ? '/' : location.pathname }}
            />
          }
        />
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

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        open={sidebarOpen}
        collapsed={sidebarCollapsed}
        onNavigate={() => setSidebarOpen(false)}
        onToggleCollapse={toggleSidebar}
      />
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          role="presentation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="main-area">
        <Header onMenu={() => setSidebarOpen(true)} />
        <main className="content">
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
        </main>
      </div>
    </div>
  );
}
