import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';

import LandingPage from './pages/LandingPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import LeaderboardPage from './pages/LeaderboardPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import JobFeedPage from './pages/JobFeedPage.jsx';
import MatchAnalyzerPage from './pages/MatchAnalyzerPage.jsx';
import BountyDirectoryPage from './pages/BountyDirectoryPage.jsx';
import SubmissionPortalPage from './pages/SubmissionPortalPage.jsx';
import ResumeWorkspacePage from './pages/ResumeWorkspacePage.jsx';
import ApplicationTrackerPage from './pages/ApplicationTrackerPage.jsx';
import RecruiterReviewPage from './pages/RecruiterReviewPage.jsx';
import AdminPanelPage from './pages/AdminPanelPage.jsx';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="page-main">
        <div className="container"><div className="empty-state">Loading session…</div></div>
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (roles && !roles.includes(user.role)) {
    const fallback = user.role === 'admin' ? '/admin' : user.role === 'recruiter' ? '/review' : '/dashboard';
    return <Navigate to={fallback} replace />;
  }
  return children;
}

export default function App() {
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <Navbar />
      <main id="main-content" tabIndex={-1} style={{ flex: 1 }}>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/login" element={<Navigate to="/auth" replace />} />
          <Route path="/register" element={<Navigate to="/auth?mode=register" replace />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/jobs" element={<JobFeedPage />} />
          <Route path="/jobs/:id/match" element={<MatchAnalyzerPage />} />
          <Route path="/bounties" element={<BountyDirectoryPage />} />
          <Route path="/bounties/:id" element={<SubmissionPortalPage />} />

          {/* Candidate Core */}
          <Route path="/dashboard" element={<ProtectedRoute roles={['candidate', 'admin']}><DashboardPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute roles={['candidate', 'admin']}><ProfilePage /></ProtectedRoute>} />
          <Route path="/resume" element={<ProtectedRoute roles={['candidate', 'admin']}><ResumeWorkspacePage /></ProtectedRoute>} />
          <Route path="/tracker" element={<ProtectedRoute roles={['candidate', 'admin']}><ApplicationTrackerPage /></ProtectedRoute>} />

          {/* Staff */}
          <Route path="/review" element={<ProtectedRoute roles={['recruiter', 'admin']}><RecruiterReviewPage /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminPanelPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
