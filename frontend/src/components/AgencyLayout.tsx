import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  Users,
  Search,
  Globe,
  Fingerprint,
} from 'lucide-react';

interface AgencyLayoutProps {
  children: ReactNode;
}

const AgencyLayout = ({ children }: AgencyLayoutProps) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/agency/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/agency/seafarers', label: 'Manage Seafarers', icon: Users },
    { path: '/agency/validate-seafarer', label: 'Validate Seafarer', icon: Search },
    { path: '/agency/visa', label: 'Visa Management', icon: Globe },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-blue-100 flex flex-col">
      {/* Fixed Header */}
      <header className="fixed top-0 left-0 right-0 bg-white shadow-md border-b border-gray-200 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-ocean-blue flex items-center gap-2">
                <span className="text-3xl">🌊</span>
                <span>Ocean Gate</span>
              </h1>
            </div>
            <div className="flex gap-3 items-center">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-gray-700 font-medium text-sm">{user?.name || user?.email}</span>
                {user?.companyName && (
                  <span className="text-gray-500 text-xs">{user.companyName}</span>
                )}
              </div>
              <Button
                onClick={handleLogout}
                variant="outline"
                className="border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Bar */}
      <nav className="fixed top-16 left-0 right-0 bg-white border-b border-gray-200 shadow-sm z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || 
                (item.path !== '/agency/dashboard' && location.pathname.startsWith(item.path));
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-ocean-blue border-b-2 border-ocean-blue bg-blue-50'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Scrollable Content Area */}
      <main className="flex-1 overflow-y-auto pt-32 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </div>
      </main>

      {/* Fixed Footer */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-md z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">
                © {new Date().getFullYear()} Ocean Gate. All rights reserved.
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">
                {user?.companyName && `${user.companyName} • `}
                {user?.agencyCode && `Agency Code: ${user.agencyCode}`}
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AgencyLayout;



