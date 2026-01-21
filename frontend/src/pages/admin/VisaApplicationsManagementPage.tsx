import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import adminService from '@/services/adminService';
import { Search, Eye, Trash2, RotateCcw, Filter } from 'lucide-react';

const VisaApplicationsManagementPage = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchApplications = async (page: number = 1, searchTerm: string = '', status: string = '', country: string = '', showDeleted: boolean = false) => {
    try {
      setLoading(true);
      const data = await adminService.getVisaApplications({
        page,
        limit: 20,
        search: searchTerm || undefined,
        status: status || undefined,
        country: country || undefined,
        includeDeleted: showDeleted,
      });
      setApplications(data.applications || []);
      setPagination(data.pagination);
    } catch (error: any) {
      console.error('Failed to fetch visa applications:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications(currentPage, search, statusFilter, countryFilter, includeDeleted);
  }, [currentPage, includeDeleted]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchApplications(1, search, statusFilter, countryFilter, includeDeleted);
  };

  const handleDelete = async (id: string, referenceNumber: string) => {
    if (!confirm(`Are you sure you want to temporarily delete visa application ${referenceNumber || id}? This is a soft delete and can be restored.`)) return;
    try {
      await adminService.deleteVisaApplication(id);
      fetchApplications(currentPage, search, statusFilter, countryFilter, includeDeleted);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete visa application');
    }
  };

  const handleRestore = async (id: string) => {
    if (!confirm('Are you sure you want to restore this visa application?')) return;
    try {
      await adminService.restoreVisaApplication(id);
      fetchApplications(currentPage, search, statusFilter, countryFilter, includeDeleted);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to restore visa application');
    }
  };

  const handlePermanentDelete = async (id: string, referenceNumber: string) => {
    const confirmMessage = `⚠️ WARNING: This will PERMANENTLY delete visa application ${referenceNumber || id}.\n\nThis action cannot be undone!\n\nThis is for testing purposes only.\n\nAre you absolutely sure you want to proceed?`;
    if (!confirm(confirmMessage)) return;
    
    // Double confirmation for permanent delete
    if (!confirm('Final confirmation: This will permanently delete the visa application. This cannot be undone. Proceed?')) return;
    
    try {
      await adminService.permanentlyDeleteVisaApplication(id);
      alert('Visa application permanently deleted (for testing purposes)');
      fetchApplications(currentPage, search, statusFilter, countryFilter, includeDeleted);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to permanently delete visa application');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { bg: string; text: string }> = {
      DRAFT: { bg: 'bg-gray-100', text: 'text-gray-800' },
      PENDING_DOCUMENTS: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      DOCUMENTS_SUBMITTED: { bg: 'bg-blue-100', text: 'text-blue-800' },
      BIOMETRICS_PENDING: { bg: 'bg-orange-100', text: 'text-orange-800' },
      BIOMETRICS_COLLECTED: { bg: 'bg-purple-100', text: 'text-purple-800' },
      SUBMITTED_TO_EMBASSY: { bg: 'bg-indigo-100', text: 'text-indigo-800' },
      UNDER_REVIEW: { bg: 'bg-blue-100', text: 'text-blue-800' },
      APPROVED: { bg: 'bg-green-100', text: 'text-green-800' },
      REJECTED: { bg: 'bg-red-100', text: 'text-red-800' },
      ISSUED: { bg: 'bg-emerald-100', text: 'text-emerald-800' },
      COLLECTED: { bg: 'bg-teal-100', text: 'text-teal-800' },
      CANCELLED: { bg: 'bg-gray-100', text: 'text-gray-800' },
    };
    
    const config = statusConfig[status] || { bg: 'bg-gray-100', text: 'text-gray-800' };
    
    return (
      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${config.bg} ${config.text}`}>
        {status.replace(/_/g, ' ')}
      </span>
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Visa Applications Management</h1>
            <p className="text-gray-600 mt-1">Manage and view all visa applications</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Visa Applications</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Filters */}
            <div className="mb-4 flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="flex gap-2">
                  <Input
                    placeholder="Search by reference, seafarer name/ID, country, or agency..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    className="flex-1"
                  />
                  <Button onClick={handleSearch}>
                    <Search className="w-4 h-4 mr-2" />
                    Search
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                    fetchApplications(1, search, e.target.value, countryFilter, includeDeleted);
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Status</option>
                  <option value="DRAFT">Draft</option>
                  <option value="DOCUMENTS_SUBMITTED">Documents Submitted</option>
                  <option value="BIOMETRICS_PENDING">Biometrics Pending</option>
                  <option value="BIOMETRICS_COLLECTED">Biometrics Collected</option>
                  <option value="SUBMITTED_TO_EMBASSY">Submitted to Embassy</option>
                  <option value="UNDER_REVIEW">Under Review</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                  <option value="ISSUED">Issued</option>
                  <option value="COLLECTED">Collected</option>
                </select>
                <Input
                  type="text"
                  placeholder="Country"
                  value={countryFilter}
                  onChange={(e) => {
                    setCountryFilter(e.target.value);
                    setCurrentPage(1);
                    fetchApplications(1, search, statusFilter, e.target.value, includeDeleted);
                  }}
                  className="w-32"
                />
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={includeDeleted}
                    onChange={(e) => {
                      setIncludeDeleted(e.target.checked);
                      setCurrentPage(1);
                      fetchApplications(1, search, statusFilter, countryFilter, e.target.checked);
                    }}
                    className="rounded"
                  />
                  Show Deleted
                </label>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-8">Loading...</div>
            ) : applications.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {includeDeleted ? 'No visa applications found (including deleted)' : 'No visa applications found'}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Reference
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Country / Type
                        </th>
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
                      {applications.map((app) => (
                        <tr key={app.id} className={`hover:bg-gray-50 ${app.deletedAt ? 'opacity-60 bg-red-50' : ''}`}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                            {app.referenceNumber || app.id.slice(0, 8)}
                            {app.deletedAt && (
                              <span className="ml-2 px-2 py-0.5 text-xs bg-red-100 text-red-800 rounded">
                                DELETED
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            <div>{app.country}</div>
                            <div className="text-xs text-gray-500">{app.visaType}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            <div>{app.seafarer?.name || 'N/A'}</div>
                            <div className="text-xs text-gray-500 font-mono">{app.seafarer?.uniqueId || 'N/A'}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {app.agency?.companyName || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getStatusBadge(app.status)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(app.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/admin/visa-applications/${app.id}`)}
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {app.deletedAt ? (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRestore(app.id)}
                                  className="text-green-600 hover:text-green-700"
                                  title="Restore"
                                >
                                  <RotateCcw className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handlePermanentDelete(app.id, app.referenceNumber || app.id)}
                                  className="text-red-800 hover:text-red-900 hover:bg-red-50 border border-red-300"
                                  title="Permanently Delete (For Testing Only - Cannot be undone)"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDelete(app.id, app.referenceNumber || app.id)}
                                  className="text-red-600 hover:text-red-700"
                                  title="Delete (Temporary - Can be restored)"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handlePermanentDelete(app.id, app.referenceNumber || app.id)}
                                  className="text-red-800 hover:text-red-900 hover:bg-red-50 border border-red-300"
                                  title="Permanently Delete (For Testing Only - Cannot be undone)"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </>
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
                      Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
                      {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} results
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={pagination.page === 1}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))}
                        disabled={pagination.page === pagination.totalPages}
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

export default VisaApplicationsManagementPage;

