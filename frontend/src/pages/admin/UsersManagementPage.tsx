import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import adminService from '@/services/adminService';
import type { User } from '@/services/adminService';
import { Search, Eye, Trash2, CheckCircle, MailCheck } from 'lucide-react';

const UsersManagementPage = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const fetchUsers = async (page: number = 1, searchTerm: string = '') => {
    try {
      setLoading(true);
      const data = await adminService.getUsers({ page, limit: 20, search: searchTerm || undefined });
      setUsers(data.users || []);
      setPagination(data.pagination);
    } catch (error: any) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(currentPage, search);
  }, [currentPage]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchUsers(1, search);
  };

  const handleDelete = async (id: string, email: string) => {
    if (!confirm(`Are you sure you want to delete user ${email}?`)) return;
    try {
      await adminService.deleteUser(id);
      fetchUsers(currentPage, search);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete user');
    }
  };

  const handleVerifyEmail = async (id: string, email: string, alreadyVerified: boolean) => {
    const message = alreadyVerified
      ? `Are you sure you want to re-verify email for ${email}? This will bypass the normal verification process.`
      : `Are you sure you want to verify email for ${email}? This will bypass the normal verification process.`;
    
    if (!confirm(message)) return;
    
    try {
      await adminService.verifyUserEmail(id);
      fetchUsers(currentPage, search);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to verify email');
    }
  };

  const handleBulkVerify = async () => {
    const unverifiedUsers = users.filter(u => !u.emailVerified);
    if (unverifiedUsers.length === 0) {
      alert('No unverified users to verify');
      return;
    }
    
    if (!confirm(`Are you sure you want to verify emails for ${unverifiedUsers.length} user(s)? This will bypass the normal verification process.`)) return;
    
    try {
      await Promise.all(unverifiedUsers.map(user => adminService.verifyUserEmail(user.id)));
      fetchUsers(currentPage, search);
      alert(`Successfully verified ${unverifiedUsers.length} user(s)`);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to verify some emails');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
            <p className="text-gray-600 mt-2">Manage seafarers and their accounts</p>
          </div>
          {users.some(u => !u.emailVerified) && (
            <Button onClick={handleBulkVerify} variant="outline" className="flex items-center gap-2">
              <MailCheck className="h-4 w-4" />
              Verify All Unverified
            </Button>
          )}
        </div>

        {/* Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex gap-2">
              <Input
                placeholder="Search by email, name, or unique ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="flex-1"
              />
              <Button onClick={handleSearch}>
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <CardTitle>Users ({pagination.total})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading...</div>
            ) : users.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No users found</div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Email
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Unique ID
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Employment
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {users.map((user) => (
                        <tr key={user.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {user.email}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {[user.firstName, user.middleName, user.lastName].filter(Boolean).join(' ') || user.firstName || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                            {user.uniqueId}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {user.emailVerified ? (
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                Verified
                              </span>
                            ) : (
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                              user.employmentStatus === 'EMPLOYED' ? 'bg-blue-100 text-blue-800' :
                              user.employmentStatus === 'PENDING_CONFIRMATION' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {user.employmentStatus}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/admin/users/${user.id}`)}
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant={user.emailVerified ? "outline" : "default"}
                              size="sm"
                              onClick={() => handleVerifyEmail(user.id, user.email, user.emailVerified)}
                              title={user.emailVerified ? "Re-verify Email (Bypass)" : "Verify Email (Bypass)"}
                              className={user.emailVerified ? "text-green-600 border-green-600 hover:bg-green-50" : "bg-green-600 hover:bg-green-700 text-white"}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              {user.emailVerified ? 'Re-verify' : 'Verify'}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(user.id, user.email)}
                              className="text-red-600 hover:text-red-700"
                              title="Delete User"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="mt-4 flex items-center justify-between">
                    <div className="text-sm text-gray-700">
                      Showing {((currentPage - 1) * pagination.limit) + 1} to{' '}
                      {Math.min(currentPage * pagination.limit, pagination.total)} of{' '}
                      {pagination.total} users
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.min(pagination.totalPages, p + 1))}
                        disabled={currentPage === pagination.totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default UsersManagementPage;

