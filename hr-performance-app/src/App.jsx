import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RouteProviders } from './components/RouteProviders';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import {
  // Main pages
  Dashboard,
  MyReviews,
  NewReview,
  // Manager pages
  Team,
  TeamOverview,
  Approvals,
  NineGrid,
  // HR pages
  HRDashboard,
  AllReviews,
  HistoryDashboard,
  AnalyticsDashboard,
  CalibrationList,
  CalibrationSession,
  CalibrationReport,
  Reports,
  Calibration,
  // Shared pages
  ReviewForm,
  ReviewDetail,
  NotFound,
  // Admin pages
  AdminLayout,
  AdminDashboard,
  UserManagement,
  OrgChart,
  TeamsManagement,
  FunctionTitles,
  TovLevels,
  Competencies,
  OpCoManagement,
  GlobalDashboard,
  ImportReviews,
  ImportEmployees,
  StartNewYear,
  WorkflowSettings,
  BrandingSettings,
} from './pages';
import './App.css';
import './styles/accessibility.css';

function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="loading-content">
        <img src="/TSS_logo.png" alt="Total Specific Solutions" className="loading-logo" />
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    </div>
  );
}

function AuthErrorScreen({ error, onRetry }) {
  return (
    <div className="error-screen">
      <div className="error-content">
        <img src="/TSS_logo.png" alt="Total Specific Solutions" className="error-logo" />
        <h2>Authentication Error</h2>
        <p>{error || 'An error occurred during authentication.'}</p>
        <button onClick={onRetry} className="retry-button">
          Try Again
        </button>
      </div>
    </div>
  );
}

// Privacy page component
function PrivacyPage() {
  const navigate = useNavigate();
  return <PrivacyPolicy onBack={() => navigate(-1)} />;
}

// Admin index route handler - redirects HR to teams
function AdminIndexRoute() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');

  // HR users go directly to teams, admins see dashboard
  if (!isAdmin) {
    return <Navigate to="/admin/teams" replace />;
  }

  return <AdminDashboard />;
}

// Main app router
function AppRouter() {
  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/privacy"
        element={
          <LanguageProvider>
            <PrivacyPage />
          </LanguageProvider>
        }
      />

      {/* Protected routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <RouteProviders>
              <Dashboard />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-reviews"
        element={
          <ProtectedRoute>
            <RouteProviders>
              <MyReviews />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      <Route
        path="/review/new"
        element={
          <ProtectedRoute roles={['MANAGER', 'HR', 'ADMIN']}>
            <RouteProviders>
              <NewReview />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      <Route
        path="/team"
        element={
          <ProtectedRoute roles={['MANAGER', 'HR', 'ADMIN']}>
            <RouteProviders>
              <TeamOverview />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      <Route
        path="/approvals"
        element={
          <ProtectedRoute roles={['MANAGER', 'HR', 'ADMIN']}>
            <RouteProviders>
              <Approvals />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      <Route
        path="/nine-grid"
        element={
          <ProtectedRoute roles={['MANAGER', 'HR', 'ADMIN']}>
            <RouteProviders>
              <NineGrid />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      <Route
        path="/hr/dashboard"
        element={
          <ProtectedRoute roles={['HR', 'ADMIN']}>
            <RouteProviders>
              <HRDashboard />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      <Route
        path="/hr/reviews"
        element={
          <ProtectedRoute roles={['HR', 'ADMIN']}>
            <RouteProviders>
              <AllReviews />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      {/* History Dashboard - own history */}
      <Route
        path="/history"
        element={
          <ProtectedRoute>
            <RouteProviders>
              <HistoryDashboard />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      {/* History Dashboard - view other user (Manager+) */}
      <Route
        path="/history/:userId"
        element={
          <ProtectedRoute roles={['MANAGER', 'HR', 'ADMIN']}>
            <RouteProviders>
              <HistoryDashboard />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      {/* Analytics Dashboard - HR+ only */}
      <Route
        path="/analytics"
        element={
          <ProtectedRoute roles={['HR', 'ADMIN']}>
            <RouteProviders>
              <AnalyticsDashboard />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      {/* Calibration Sessions - HR+ only */}
      <Route
        path="/calibration"
        element={
          <ProtectedRoute roles={['HR', 'ADMIN']}>
            <RouteProviders>
              <CalibrationList />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      <Route
        path="/calibration/:id"
        element={
          <ProtectedRoute roles={['HR', 'ADMIN']}>
            <RouteProviders>
              <CalibrationSession />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      <Route
        path="/calibration/:id/report"
        element={
          <ProtectedRoute roles={['HR', 'ADMIN']}>
            <RouteProviders>
              <CalibrationReport />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      {/* Admin Portal with nested routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={['HR', 'ADMIN']}>
            <RouteProviders showSidebar={false}>
              <AdminLayout />
            </RouteProviders>
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminIndexRoute />} />
        <Route path="users" element={<UserManagement />} />
        <Route path="org-chart" element={<OrgChart />} />
        <Route path="teams" element={<TeamsManagement />} />
        <Route path="function-titles" element={<FunctionTitles />} />
        <Route path="tov-levels" element={<TovLevels />} />
        <Route path="competencies" element={<Competencies />} />
        <Route path="import" element={<ImportReviews />} />
        <Route path="import-employees" element={<ImportEmployees />} />
        <Route path="start-new-year" element={<StartNewYear />} />
        <Route path="settings" element={<WorkflowSettings />} />
        <Route
          path="opcos"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <OpCoManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="global"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <GlobalDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="branding"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <BrandingSettings />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* API-backed review form */}
      <Route
        path="/review/:reviewId"
        element={
          <ProtectedRoute>
            <RouteProviders showSidebar={false} includeFormProvider={false}>
              <ReviewForm />
            </RouteProviders>
          </ProtectedRoute>
        }
      />

      {/* Catch-all - 404 page */}
      <Route
        path="*"
        element={
          <ProtectedRoute>
            <RouteProviders>
              <NotFound />
            </RouteProviders>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function App() {
  const { isLoading, error, login } = useAuth();

  // Show loading screen while authenticating
  if (isLoading) {
    return <LoadingScreen />;
  }

  // Show error screen if authentication failed
  if (error) {
    return <AuthErrorScreen error={error} onRetry={() => login()} />;
  }

  return (
    <BrowserRouter>
      <AppRouter />
    </BrowserRouter>
  );
}

export default App;
