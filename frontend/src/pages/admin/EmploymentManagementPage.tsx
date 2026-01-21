import { useEffect, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import adminService from '@/services/adminService';
import type { EmploymentConfirmation } from '@/services/adminService';
import { CheckCircle, XCircle } from 'lucide-react';

const EmploymentManagementPage = () => {
  const [confirmations, setConfirmations] = useState<EmploymentConfirmation[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const fetchConfirmations = async (page: number = 1, status: string = '') => {
    try {
      setLoading(true);
      const data = await adminService.getEmploymentConfirmations({
        page,
        limit: 20,
        status: status || undefined,
      });
      setConfirmations(data.confirmations || []);
      setPagination(data.pagination);
    } catch (error: any) {
      console.error('Failed to fetch employment confirmations:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfirmations(currentPage, statusFilter);
  }, [currentPage]);

  const handleStatusChange = (id: string, status: string) => {
    if (!confirm(`Are you sure you want to change status to ${status}?`)) return;
    adminService
      .updateEmploymentStatus(id, status)
      .then(() => {
        fetchConfirmations(currentPage, statusFilter);
      })
      .catch((error: any) => {
        alert(error.response?.data?.error || 'Failed to update status');
      });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'EMPLOYED':
        return 'bg-green-100 text-green-800';
      case 'UNEMPLOYED':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Employment Management</h1>
          <p className="text-gray-600 mt-2">Manage employment confirmations and status</p>
        </div>

        {/* Filter */}
        <Card>
          <CardContent className="pt-6">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
                fetchConfirmations(1, e.target.value);
              }}
              className="px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="">All Status</option>
              <option value="EMPLOYED">Employed</option>
              <option value="UNEMPLOYED">Unemployed</option>
              <option value="PENDING_CONFIRMATION">Pending</option>
            </select>
          </CardContent>
        </Card>

        {/* Confirmations Table */}
        <Card>
          <CardHeader>
            <CardTitle>Employment Confirmations ({pagination.total})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading...</div>
            ) : confirmations.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No confirmations found</div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Seafarer
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Agency
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Created
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {confirmations.map((confirmation) => (
                        <tr key={confirmation.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">
                              {confirmation.seafarer?.name || confirmation.seafarer?.email}
                            </div>
                            <div className="text-xs text-gray-500">
                              {confirmation.seafarer?.uniqueId}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">
                              {confirmation.agency?.companyName}
                            </div>
                            <div className="text-xs text-gray-500">
                              {confirmation.agency?.agencyCode}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(confirmation.status)}`}>
                              {confirmation.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(confirmation.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                            {confirmation.status !== 'EMPLOYED' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleStatusChange(confirmation.id, 'EMPLOYED')}
                                title="Set as Employed"
                              >
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              </Button>
                            )}
                            {confirmation.status !== 'UNEMPLOYED' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleStatusChange(confirmation.id, 'UNEMPLOYED')}
                                title="Set as Unemployed"
                              >
                                <XCircle className="h-4 w-4 text-gray-600" />
                              </Button>
                            )}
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
                      {pagination.total} confirmations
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

export default EmploymentManagementPage;

