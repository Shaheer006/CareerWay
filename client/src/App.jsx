import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';

import LandingPage from './pages/LandingPage.jsx';

const AuthPage = lazy(() => import('./pages/AuthPage.jsx'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));
const JobFeedPage = lazy(() => import('./pages/JobFeedPage.jsx'));
const MatchAnalyzerPage = lazy(() => import('./pages/MatchAnalyzerPage.jsx'));
const BountyDirectoryPage = lazy(() => import('./pages/BountyDirectoryPage.jsx'));
const SubmissionPortalPage = lazy(() => import('./pages/SubmissionPortalPage.jsx'));
const ResumeWorkspacePage = lazy(() => import('./pages/ResumeWorkspacePage.jsx'));
const ApplicationTrackerPage = lazy(() => import('./pages/ApplicationTrackerPage.jsx'));
const RecruiterReviewPage = lazy(() => import('./pages/RecruiterReviewPage.jsx'));
const AdminPanelPage = lazy(() => import('./pages/AdminPanelPage.jsx'));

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
        <Suspense
          fallback={
            <div className="page-main">
              <div className="container"><div className="empty-state">Loading…</div></div>
            </div>
          }
        >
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
        </Suspense>
      </main>
    </div>
  );
}
