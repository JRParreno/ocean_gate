import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import adminService from '@/services/adminService';
import type { Embassy } from '@/services/adminService';
import { Search, Eye, Trash2, CheckCircle, MailCheck, Building2 } from 'lucide-react';

const EmbassiesManagementPage = () => {
  const navigate = useNavigate();
  const [embassies, setEmbassies] = useState<Embassy[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const fetchEmbassies = async (page: number = 1, searchTerm: string = '') => {
    try {
      setLoading(true);
      const data = await adminService.getEmbassies({ page, limit: 20, search: searchTerm || undefined });
      setEmbassies(data.embassies || []);
      setPagination(data.pagination);
    } catch (error: any) {
      console.error('Failed to fetch embassies:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmbassies(currentPage, search);
  }, [currentPage]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchEmbassies(1, search);
  };

  const handleDelete = async (id: string, email: string) => {
    if (!confirm(`Are you sure you want to delete embassy ${email}?`)) return;
    try {
      await adminService.deleteEmbassy(id);
      fetchEmbassies(currentPage, search);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete embassy');
    }
  };

  const handleVerifyEmail = async (id: string, email: string, alreadyVerified: boolean) => {
    const message = alreadyVerified
      ? `Are you sure you want to re-verify email for ${email}? This will bypass the normal verification process.`
      : `Are you sure you want to verify email for ${email}? This will bypass the normal verification process.`;
    
    if (!confirm(message)) return;
    
    try {
      await adminService.verifyEmbassyEmail(id);
      fetchEmbassies(currentPage, search);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to verify email');
    }
  };

  const handleBulkVerify = async () => {
    const unverifiedEmbassies = embassies.filter(e => !e.emailVerified);
    if (unverifiedEmbassies.length === 0) {
      alert('No unverified embassies to verify');
      return;
    }
    
    if (!confirm(`Are you sure you want to verify emails for ${unverifiedEmbassies.length} embassy(ies)? This will bypass the normal verification process.`)) return;
    
    try {
      await Promise.all(unverifiedEmbassies.map(embassy => adminService.verifyEmbassyEmail(embassy.id)));
      fetchEmbassies(currentPage, search);
      alert(`Successfully verified ${unverifiedEmbassies.length} embassy(ies)`);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to verify some emails');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Embassy Management</h1>
            <p className="text-gray-600 mt-2">Manage embassies and their accounts</p>
          </div>
          {embassies.some(e => !e.emailVerified) && (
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
                placeholder="Search by email, name, or country..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="flex-1"
              />
              <Button onClick={handleSearch} className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Embassies Table */}
        <Card>
          <CardHeader>
            <CardTitle>Embassies</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="text-4xl mb-4 animate-pulse">🌊</div>
                  <p className="text-gray-600">Loading embassies...</p>
                </div>
              </div>
            ) : embassies.length === 0 ? (
              <div className="text-center py-12">
                <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No embassies found</p>
              </div>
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
                          Country
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Visa Applications
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {embassies.map((embassy) => (
                        <tr key={embassy.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {embassy.email}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {embassy.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {embassy.country}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {embassy.emailVerified ? (
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                Verified
                              </span>
                            ) : (
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {embassy._count?.visaApplications || 0}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/admin/embassies/${embassy.id}`)}
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant={embassy.emailVerified ? "outline" : "default"}
                              size="sm"
                              onClick={() => handleVerifyEmail(embassy.id, embassy.email, embassy.emailVerified)}
                              title={embassy.emailVerified ? "Re-verify Email (Bypass)" : "Verify Email (Bypass)"}
                              className={embassy.emailVerified ? "text-green-600 border-green-600 hover:bg-green-50" : "bg-green-600 hover:bg-green-700 text-white"}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              {embassy.emailVerified ? 'Re-verify' : 'Verify'}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(embassy.id, embassy.email)}
                              className="text-red-600 hover:text-red-700"
                              title="Delete Embassy"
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
                      {pagination.total} embassies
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

export default EmbassiesManagementPage;

