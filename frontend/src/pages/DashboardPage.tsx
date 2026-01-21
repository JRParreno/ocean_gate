import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

const DashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect admins to admin dashboard
    if (user?.role === 'ADMIN') {
      navigate('/admin/dashboard', { replace: true });
      return;
    }
    // Redirect seafarers to seafarer dashboard
    if (user?.role === 'SEAFARER') {
      navigate('/seafarer/dashboard', { replace: true });
      return;
    }
    // Redirect manning agencies to agency dashboard
    if (user?.role === 'MANNING_AGENCY') {
      navigate('/agency/dashboard', { replace: true });
      return;
    }
    // Redirect embassy users to embassy dashboard
    if (user?.role === 'EMBASSY') {
      navigate('/embassy/dashboard', { replace: true });
      return;
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-ocean-blue-dark via-ocean-blue to-ocean-blue-light">
      <nav className="bg-white/10 backdrop-blur-md border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-white">
                🌊 Ocean Gate
              </h1>
            </div>
            <div className="flex gap-4 items-center">
              <span className="text-white">{user?.name || user?.email}</span>
              <Button
                onClick={logout}
                variant="outline"
                className="bg-white/10 text-white border-white hover:bg-white hover:text-ocean-blue"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="bg-white rounded-xl shadow-2xl p-8">
          <h1 className="text-3xl font-bold text-ocean-blue mb-6">Dashboard</h1>
          
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <h2 className="text-xl font-semibold mb-2">Welcome, {user?.name || user?.email}!</h2>
              <p className="text-gray-600">Role: <span className="font-semibold">{user?.role}</span></p>
              {user?.uniqueId && (
                <p className="text-gray-600">Unique ID: <span className="font-semibold">{user.uniqueId}</span></p>
              )}
              {user?.agencyCode && (
                <p className="text-gray-600">Agency Code: <span className="font-semibold">{user.agencyCode}</span></p>
              )}
              {user?.companyName && (
                <p className="text-gray-600">Company: <span className="font-semibold">{user.companyName}</span></p>
              )}
            </div>

            <div className="mt-8">
              {user?.role === 'MANNING_AGENCY' && (
                <div className="mb-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Link
                      to="/agency/seafarers"
                      className="inline-flex items-center justify-center px-6 py-3 bg-ocean-blue text-white rounded-lg font-semibold hover:bg-ocean-blue-dark transition-colors shadow-md hover:shadow-lg"
                    >
                      👥 Manage Seafarers
                    </Link>
                    <Link
                      to="/agency/validate-seafarer"
                      className="inline-flex items-center justify-center px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg"
                    >
                      🔍 Validate Seafarer
                    </Link>
                    <Link
                      to="/agency/visa"
                      className="inline-flex items-center justify-center px-6 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors shadow-md hover:shadow-lg"
                    >
                      🌐 Visa Management
                    </Link>
                  </div>
                </div>
              )}
              <p className="text-gray-600 mb-4">Dashboard features coming soon...</p>
              <Link to="/" className="text-ocean-blue hover:underline">
                ← Back to home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;

