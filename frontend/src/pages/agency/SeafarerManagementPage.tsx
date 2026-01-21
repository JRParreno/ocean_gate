import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TableRowShimmer } from '@/components/ui/shimmer';
import AgencyLayout from '@/components/AgencyLayout';
import employmentService, { type Seafarer, type SeafarersStatsResponse } from '@/services/employmentService';
import { 
  Search, 
  User, 
  Mail, 
  CheckCircle, 
  XCircle, 
  FileCheck, 
  AlertCircle, 
  Loader2,
  Briefcase,
  Users,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  FileX
} from 'lucide-react';

const SeafarerManagementPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [seafarers, setSeafarers] = useState<Seafarer[]>([]);
  const [stats, setStats] = useState<SeafarersStatsResponse['stats'] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [employmentStatusFilter, setEmploymentStatusFilter] = useState<string>('all');
  const [rankFilter, setRankFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  const fetchSeafarers = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params: any = {
        page: currentPage,
        limit,
      };

      if (searchTerm.trim()) {
        params.search = searchTerm.trim();
      }

      if (employmentStatusFilter !== 'all') {
        params.employmentStatus = employmentStatusFilter;
      }

      if (rankFilter !== 'all') {
        params.rank = rankFilter;
      }

      const response = await employmentService.getAgencySeafarers(params);
      setSeafarers(response.seafarers);
      setTotalPages(response.pagination.totalPages);
      setTotal(response.pagination.total);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load seafarers');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const response = await employmentService.getAgencySeafarersStats();
      setStats(response.stats);
    } catch (err: any) {
      console.error('Failed to load statistics:', err);
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    fetchSeafarers();
  }, [currentPage, employmentStatusFilter, rankFilter]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchSeafarers();
  };

  const handleRowClick = (uniqueId: string) => {
    navigate(`/agency/seafarer/${uniqueId}`);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getDocumentsStatus = (documents: Seafarer['documents']) => {
    const passport = documents.find(d => d.type === 'PASSPORT');
    const recordBook = documents.find(d => d.type === 'SEAFARERS_RECORD_BOOK');
    const totalCount = [passport, recordBook].filter(Boolean).length;
    const allVerified = [passport, recordBook].every(doc => doc?.verificationStatus === 'VERIFIED');
    return { totalCount, passport, recordBook, allVerified };
  };

  return (
    <AgencyLayout>
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Seafarer Management</h1>
          <p className="text-gray-600 text-lg">Manage and track all seafarers in your agency</p>
        </div>

        {/* Statistics Cards */}
        {statsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="shadow-lg">
                <CardContent className="pt-6">
                  <div className="animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Total Seafarers
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">{stats.total}</div>
                <p className="text-xs text-gray-500 mt-1">All seafarers in your agency</p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <Briefcase className="w-4 h-4" />
                  Employed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">{stats.employment.employed}</div>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.total > 0 ? Math.round((stats.employment.employed / stats.total) * 100) : 0}% of total
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Email Verified
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">{stats.verification.emailVerified}</div>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.total > 0 ? Math.round((stats.verification.emailVerified / stats.total) * 100) : 0}% verified
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <FileCheck className="w-4 h-4" />
                  With Documents
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-600">{stats.documents.withDocuments}</div>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.total > 0 ? Math.round((stats.documents.withDocuments / stats.total) * 100) : 0}% have documents
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Search and Filters */}
        <Card className="mb-6 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5 text-ocean-blue" />
              Search & Filter
            </CardTitle>
            <CardDescription>Search seafarers by name, email, unique ID, or seaman book number</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Search by name, email, unique ID, or seaman book number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  className="flex-1 h-11"
                />
                <Button
                  onClick={handleSearch}
                  disabled={loading}
                  className="h-11 bg-ocean-blue hover:bg-ocean-blue-dark text-white"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                </Button>
              </div>
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-gray-500" />
                  <label className="text-sm font-medium text-gray-700">Employment Status:</label>
                  <select
                    value={employmentStatusFilter}
                    onChange={(e) => {
                      setEmploymentStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <option value="all">All</option>
                    <option value="EMPLOYED">Employed</option>
                    <option value="UNEMPLOYED">Unemployed</option>
                    <option value="PENDING_CONFIRMATION">Pending</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium text-gray-700">Rank:</label>
                  <select
                    value={rankFilter}
                    onChange={(e) => {
                      setRankFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <option value="all">All</option>
                    <option value="CADETS">Cadets</option>
                    <option value="MESSMAN">Messman</option>
                    <option value="GALLEY">Galley</option>
                    <option value="MOTORMAN">Motorman</option>
                  </select>
                </div>
              </div>
            </div>
            {error && (
              <div className="mt-4 p-4 bg-red-50 border-l-4 border-red-500 rounded-r-lg flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                <p className="text-sm font-medium text-red-800">{error}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Seafarers Table */}
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Seafarers List</CardTitle>
                <CardDescription>
                  {total > 0 ? `Showing ${((currentPage - 1) * limit) + 1} to ${Math.min(currentPage * limit, total)} of ${total} seafarers` : 'No seafarers found'}
                </CardDescription>
              </div>
              <Button
                onClick={() => navigate('/agency/validate-seafarer')}
                variant="outline"
                size="sm"
              >
                <Search className="w-4 h-4 mr-2" />
                Search New Seafarer
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Unique ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Rank
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Employment Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Documents
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    <TableRowShimmer columns={7} />
                  </tbody>
                </table>
              </div>
            ) : seafarers.length === 0 ? (
              <div className="text-center py-12">
                <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg mb-2">No seafarers found</p>
                <p className="text-gray-400 text-sm mb-4">
                  {searchTerm || employmentStatusFilter !== 'all' || rankFilter !== 'all'
                    ? 'Try adjusting your search or filters'
                    : 'Start by searching for a seafarer or confirming employment'}
                </p>
                <Button
                  onClick={() => navigate('/agency/validate-seafarer')}
                  className="bg-ocean-blue hover:bg-ocean-blue-dark text-white"
                >
                  <Search className="w-4 h-4 mr-2" />
                  Search Seafarer
                </Button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Unique ID
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Email
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Rank
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Employment Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Documents
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {seafarers.map((seafarer) => {
                        const { totalCount, allVerified } = getDocumentsStatus(seafarer.documents);
                        return (
                          <tr
                            key={seafarer.id}
                            className="hover:bg-blue-50 transition-colors"
                          >
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                              {seafarer.uniqueId}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              <div className="flex items-center gap-2">
                                <User className="w-4 h-4 text-gray-400" />
                                {[seafarer.firstName, seafarer.middleName, seafarer.lastName].filter(Boolean).join(' ') || seafarer.firstName || seafarer.email || seafarer.uniqueId}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              <div className="flex items-center gap-2">
                                <Mail className="w-4 h-4 text-gray-400" />
                                {seafarer.email}
                              </div>
                              {!seafarer.emailVerified && (
                                <span className="ml-2 px-2 py-0.5 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                  Unverified
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800">
                                {seafarer.rank || 'CADETS'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                seafarer.employmentStatus === 'EMPLOYED' ? 'bg-blue-100 text-blue-800' :
                                seafarer.employmentStatus === 'PENDING_CONFIRMATION' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {seafarer.employmentStatus}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                {totalCount === 2 ? (
                                  allVerified ? (
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                  ) : (
                                    <AlertCircle className="w-4 h-4 text-yellow-500" />
                                  )
                                ) : (
                                  <FileX className="w-4 h-4 text-red-500" />
                                )}
                                <span className="text-sm text-gray-900">
                                  {totalCount}/2
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRowClick(seafarer.uniqueId)}
                                className="flex items-center gap-2"
                              >
                                <Eye className="w-4 h-4" />
                                View
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-6 flex items-center justify-between">
                    <div className="text-sm text-gray-700">
                      Page {currentPage} of {totalPages}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1 || loading}
                      >
                        <ChevronLeft className="w-4 h-4 mr-1" />
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages || loading}
                      >
                        Next
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
    </AgencyLayout>
  );
};

export default SeafarerManagementPage;

