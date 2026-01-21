import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SeafarerRegisterPage from './pages/SeafarerRegisterPage';
import AgencyRegisterPage from './pages/AgencyRegisterPage';
import EmbassyRegisterPage from './pages/EmbassyRegisterPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import DashboardPage from './pages/DashboardPage';
import SeafarerProfilePage from './pages/SeafarerProfilePage';
import SeafarerDashboardPage from './pages/seafarer/SeafarerDashboardPage';
import SeafarerValidationPage from './pages/agency/SeafarerValidationPage';
import SeafarerOverviewPage from './pages/agency/SeafarerOverviewPage';
import SeafarerManagementPage from './pages/agency/SeafarerManagementPage';
import AgencyDashboardPage from './pages/agency/AgencyDashboardPage';
import VisaApplicationPage from './pages/agency/VisaApplicationPage';
import VisaManagementPage from './pages/agency/VisaManagementPage';
import BiometricsCollectionPage from './pages/agency/BiometricsCollectionPage';
import EmbassyDashboardPage from './pages/embassy/EmbassyDashboardPage';
import EmbassyApplicationDetailPage from './pages/embassy/EmbassyApplicationDetailPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import UsersManagementPage from './pages/admin/UsersManagementPage';
import UserDetailPage from './pages/admin/UserDetailPage';
import AgenciesManagementPage from './pages/admin/AgenciesManagementPage';
import AgencyDetailPage from './pages/admin/AgencyDetailPage';
import EmbassiesManagementPage from './pages/admin/EmbassiesManagementPage';
import DocumentsManagementPage from './pages/admin/DocumentsManagementPage';
import AdminsManagementPage from './pages/admin/AdminsManagementPage';
import EmploymentManagementPage from './pages/admin/EmploymentManagementPage';
import VisaApplicationsManagementPage from './pages/admin/VisaApplicationsManagementPage';
import ReportsPage from './pages/admin/ReportsPage';
import AuditLogsPage from './pages/admin/AuditLogsPage';
import './index.css';

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-pulse">🌊</div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

// Admin Protected Route Component
const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-pulse">🌊</div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== 'ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

// Agency Protected Route Component
const AgencyRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-pulse">🌊</div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== 'MANNING_AGENCY') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

// Embassy Protected Route Component
const EmbassyRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-pulse">🌊</div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== 'EMBASSY') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/register/seafarer" element={<SeafarerRegisterPage />} />
      <Route path="/register/agency" element={<AgencyRegisterPage />} />
      <Route path="/register/embassy" element={<EmbassyRegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <SeafarerProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seafarer/dashboard"
        element={
          <ProtectedRoute>
            <SeafarerDashboardPage />
          </ProtectedRoute>
        }
      />
      {/* Agency Routes */}
      <Route
        path="/agency/dashboard"
        element={
          <AgencyRoute>
            <AgencyDashboardPage />
          </AgencyRoute>
        }
      />
      <Route
        path="/agency/seafarers"
        element={
          <AgencyRoute>
            <SeafarerManagementPage />
          </AgencyRoute>
        }
      />
      <Route
        path="/agency/validate-seafarer"
        element={
          <AgencyRoute>
            <SeafarerValidationPage />
          </AgencyRoute>
        }
      />
      <Route
        path="/agency/seafarer/:uniqueId"
        element={
          <AgencyRoute>
            <SeafarerOverviewPage />
          </AgencyRoute>
        }
      />
      <Route
        path="/agency/visa/apply"
        element={
          <AgencyRoute>
            <VisaApplicationPage />
          </AgencyRoute>
        }
      />
      <Route
        path="/agency/visa/:id"
        element={
          <AgencyRoute>
            <VisaApplicationPage />
          </AgencyRoute>
        }
      />
      <Route
        path="/agency/visa"
        element={
          <AgencyRoute>
            <VisaManagementPage />
          </AgencyRoute>
        }
      />
      <Route
        path="/agency/seafarer/:uniqueId/biometrics"
        element={
          <AgencyRoute>
            <BiometricsCollectionPage />
          </AgencyRoute>
        }
      />
      {/* Admin Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <AdminRoute>
            <AdminDashboardPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <AdminRoute>
            <UsersManagementPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/users/:id"
        element={
          <AdminRoute>
            <UserDetailPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/agencies"
        element={
          <AdminRoute>
            <AgenciesManagementPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/agencies/:id"
        element={
          <AdminRoute>
            <AgencyDetailPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/embassies"
        element={
          <AdminRoute>
            <EmbassiesManagementPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/documents"
        element={
          <AdminRoute>
            <DocumentsManagementPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/admins"
        element={
          <AdminRoute>
            <AdminsManagementPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/employment"
        element={
          <AdminRoute>
            <EmploymentManagementPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <AdminRoute>
            <ReportsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <AdminRoute>
            <AuditLogsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/visa-applications"
        element={
          <AdminRoute>
            <VisaApplicationsManagementPage />
          </AdminRoute>
        }
      />
      {/* Embassy Routes */}
      <Route
        path="/embassy/dashboard"
        element={
          <EmbassyRoute>
            <EmbassyDashboardPage />
          </EmbassyRoute>
        }
      />
      <Route
        path="/embassy/applications/:id"
        element={
          <EmbassyRoute>
            <EmbassyApplicationDetailPage />
          </EmbassyRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;
