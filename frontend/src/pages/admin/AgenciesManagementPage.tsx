import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import adminService from '@/services/adminService';
import type { Agency } from '@/services/adminService';
import { Search, Eye, Trash2, CheckCircle, MailCheck } from 'lucide-react';

const AgenciesManagementPage = () => {
  const navigate = useNavigate();
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const fetchAgencies = async (page: number = 1, searchTerm: string = '') => {
    try {
      setLoading(true);
      const data = await adminService.getAgencies({ page, limit: 20, search: searchTerm || undefined });
      setAgencies(data.agencies || []);
      setPagination(data.pagination);
    } catch (error: any) {
      console.error('Failed to fetch agencies:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgencies(currentPage, search);
  }, [currentPage]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchAgencies(1, search);
  };

  const handleDelete = async (id: string, email: string) => {
    if (!confirm(`Are you sure you want to delete agency ${email}?`)) return;
    try {
      await adminService.deleteAgency(id);
      fetchAgencies(currentPage, search);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete agency');
    }
  };

  const handleVerifyEmail = async (id: string, email: string, alreadyVerified: boolean) => {
    const message = alreadyVerified
      ? `Are you sure you want to re-verify email for ${email}? This will bypass the normal verification process.`
      : `Are you sure you want to verify email for ${email}? This will bypass the normal verification process.`;
    
    if (!confirm(message)) return;
    
    try {
      await adminService.verifyAgencyEmail(id);
      fetchAgencies(currentPage, search);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to verify email');
    }
  };

  const handleBulkVerify = async () => {
    const unverifiedAgencies = agencies.filter(a => !a.emailVerified);
    if (unverifiedAgencies.length === 0) {
      alert('No unverified agencies to verify');
      return;
    }
    
    if (!confirm(`Are you sure you want to verify emails for ${unverifiedAgencies.length} agency(ies)? This will bypass the normal verification process.`)) return;
    
    try {
      await Promise.all(unverifiedAgencies.map(agency => adminService.verifyAgencyEmail(agency.id)));
      fetchAgencies(currentPage, search);
      alert(`Successfully verified ${unverifiedAgencies.length} agency(ies)`);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to verify some emails');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Agency Management</h1>
            <p className="text-gray-600 mt-2">Manage manning agencies and their accounts</p>
          </div>
          {agencies.some(a => !a.emailVerified) && (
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
                placeholder="Search by email, company name, or agency code..."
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

        {/* Agencies Table */}
        <Card>
          <CardHeader>
            <CardTitle>Agencies ({pagination.total})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading...</div>
            ) : agencies.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No agencies found</div>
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
                          Company Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Agency Code
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Employees
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {agencies.map((agency) => (
                        <tr key={agency.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {agency.email}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {agency.companyName}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                            {agency.agencyCode}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {agency.emailVerified ? (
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
                            {agency._count?.employedSeafarers || 0}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/admin/agencies/${agency.id}`)}
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant={agency.emailVerified ? "outline" : "default"}
                              size="sm"
                              onClick={() => handleVerifyEmail(agency.id, agency.email, agency.emailVerified)}
                              title={agency.emailVerified ? "Re-verify Email (Bypass)" : "Verify Email (Bypass)"}
                              className={agency.emailVerified ? "text-green-600 border-green-600 hover:bg-green-50" : "bg-green-600 hover:bg-green-700 text-white"}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              {agency.emailVerified ? 'Re-verify' : 'Verify'}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(agency.id, agency.email)}
                              className="text-red-600 hover:text-red-700"
                              title="Delete Agency"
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
                      {pagination.total} agencies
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

export default AgenciesManagementPage;

