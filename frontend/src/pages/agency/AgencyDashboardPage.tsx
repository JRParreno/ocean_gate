import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import AgencyLayout from '@/components/AgencyLayout';
import employmentService, { type Seafarer, type SeafarersStatsResponse } from '@/services/employmentService';
import visaService, { type VisaApplication } from '@/services/visaService';
import {
  Users,
  Briefcase,
  CheckCircle,
  FileCheck,
  Globe,
  Search,
  Eye,
  Loader2,
  TrendingUp,
  AlertCircle,
  User,
  Mail,
  Calendar,
  ArrowRight,
  FileX,
} from 'lucide-react';

const AgencyDashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<SeafarersStatsResponse['stats'] | null>(null);
  const [recentSeafarers, setRecentSeafarers] = useState<Seafarer[]>([]);
  const [recentVisaApplications, setRecentVisaApplications] = useState<VisaApplication[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all data in parallel
      const [statsData, seafarersData, visaData] = await Promise.all([
        employmentService.getAgencySeafarersStats(),
        employmentService.getAgencySeafarers({ page: 1, limit: 10, employmentStatus: 'EMPLOYED' }),
        visaService.getVisaApplications(),
      ]);

      setStats(statsData.stats);
      // Filter to show only employed seafarers for monitoring
      const employedSeafarers = seafarersData.seafarers.filter(s => s.employmentStatus === 'EMPLOYED');
      setRecentSeafarers(employedSeafarers.slice(0, 5));
      // Get recent visa applications (last 5)
      const sortedVisa = visaData.applications
        .sort((a, b) => new Date(b.applicationDate).getTime() - new Date(a.applicationDate).getTime())
        .slice(0, 5);
      setRecentVisaApplications(sortedVisa);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatSeafarerName = (seafarer: Seafarer) => {
    const name = [seafarer.firstName, seafarer.middleName, seafarer.lastName].filter(Boolean).join(' ');
    if (name) return name;
    if (seafarer.firstName) return seafarer.firstName;
    if (seafarer.email) return seafarer.email;
    return seafarer.uniqueId;
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { bg: string; text: string }> = {
      EMPLOYED: { bg: 'bg-blue-100', text: 'text-blue-800' },
      PENDING_CONFIRMATION: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      UNEMPLOYED: { bg: 'bg-gray-100', text: 'text-gray-800' },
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

  const getDocumentsStatus = (documents: Seafarer['documents']) => {
    const passport = documents.find(d => d.type === 'PASSPORT');
    const recordBook = documents.find(d => d.type === 'SEAFARERS_RECORD_BOOK');
    const totalCount = [passport, recordBook].filter(Boolean).length;
    const allVerified = [passport, recordBook].every(doc => doc?.verificationStatus === 'VERIFIED');
    return { totalCount, allVerified };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-blue-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-ocean-blue" />
          <p className="text-ocean-blue font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-blue-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="shadow-lg">
            <CardContent className="py-12">
              <div className="text-center">
                <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
                <p className="text-gray-800 text-lg font-semibold mb-2">{error}</p>
                <Button onClick={fetchDashboardData} className="mt-4">
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <AgencyLayout>
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Agency Dashboard</h1>
          <p className="text-gray-600 text-lg">
            Welcome back, {user?.companyName || user?.name || user?.email}! Here's your overview.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Button
            onClick={() => navigate('/agency/seafarers')}
            className="h-auto p-6 bg-ocean-blue hover:bg-ocean-blue-dark text-white shadow-lg hover:shadow-xl transition-all"
          >
            <div className="flex items-center gap-3">
              <Users className="w-6 h-6" />
              <div className="text-left">
                <div className="font-semibold text-lg">Manage Seafarers</div>
                <div className="text-sm opacity-90">View and manage all seafarers</div>
              </div>
            </div>
          </Button>
          <Button
            onClick={() => navigate('/agency/validate-seafarer')}
            variant="outline"
            className="h-auto p-6 border-2 border-indigo-600 text-indigo-600 hover:bg-indigo-50 shadow-lg hover:shadow-xl transition-all"
          >
            <div className="flex items-center gap-3">
              <Search className="w-6 h-6" />
              <div className="text-left">
                <div className="font-semibold text-lg">Validate Seafarer</div>
                <div className="text-sm">Search and validate seafarers</div>
              </div>
            </div>
          </Button>
          <Button
            onClick={() => navigate('/agency/visa')}
            variant="outline"
            className="h-auto p-6 border-2 border-purple-600 text-purple-600 hover:bg-purple-50 shadow-lg hover:shadow-xl transition-all"
          >
            <div className="flex items-center gap-3">
              <Globe className="w-6 h-6" />
              <div className="text-left">
                <div className="font-semibold text-lg">Visa Management</div>
                <div className="text-sm">Manage visa applications</div>
              </div>
            </div>
          </Button>
        </div>

        {/* Statistics Cards */}
        {stats && (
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

        {/* Additional Stats Row */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Employment Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Employed</span>
                    <span className="font-semibold text-blue-600">{stats.employment.employed}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Unemployed</span>
                    <span className="font-semibold text-gray-600">{stats.employment.unemployed}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Pending</span>
                    <span className="font-semibold text-yellow-600">{stats.employment.pending}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Rank Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Cadets</span>
                    <span className="font-semibold text-indigo-600">{stats.rank.cadets}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Messman</span>
                    <span className="font-semibold text-indigo-600">{stats.rank.messman}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Galley</span>
                    <span className="font-semibold text-indigo-600">{stats.rank.galley}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Motorman</span>
                    <span className="font-semibold text-indigo-600">{stats.rank.motorman || 0}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Document Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">With Documents</span>
                    <span className="font-semibold text-green-600">{stats.documents.withDocuments}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Without Documents</span>
                    <span className="font-semibold text-red-600">{stats.documents.withoutDocuments}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Seafarers */}
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl text-gray-800">Employee Monitoring</CardTitle>
                    <CardDescription>Currently employed seafarers in your agency</CardDescription>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/agency/seafarers')}
                  className="flex items-center gap-2"
                >
                  View All
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {recentSeafarers.length === 0 ? (
                <div className="text-center py-8">
                  <User className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 mb-4">No seafarers found</p>
                  <Button
                    onClick={() => navigate('/agency/validate-seafarer')}
                    className="bg-ocean-blue hover:bg-ocean-blue-dark text-white"
                  >
                    <Search className="w-4 h-4 mr-2" />
                    Search Seafarer
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentSeafarers.map((seafarer) => {
                    const { totalCount, allVerified } = getDocumentsStatus(seafarer.documents);
                    return (
                      <div
                        key={seafarer.id}
                        className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors cursor-pointer"
                        onClick={() => navigate(`/agency/seafarer/${seafarer.uniqueId}`)}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <User className="w-4 h-4 text-gray-400" />
                              <span className="font-semibold text-gray-900">
                                {formatSeafarerName(seafarer)}
                              </span>
                              {getStatusBadge(seafarer.employmentStatus)}
                            </div>
                            <div className="space-y-1 text-sm text-gray-600">
                              <div className="flex items-center gap-2">
                                <Mail className="w-3 h-3" />
                                <span>{seafarer.email}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs">{seafarer.uniqueId}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                {totalCount === 2 ? (
                                  allVerified ? (
                                    <CheckCircle className="w-3 h-3 text-green-500" />
                                  ) : (
                                    <AlertCircle className="w-3 h-3 text-yellow-500" />
                                  )
                                ) : (
                                  <FileX className="w-3 h-3 text-red-500" />
                                )}
                                <span>Documents: {totalCount}/2</span>
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/agency/seafarer/${seafarer.uniqueId}`);
                            }}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Visa Applications */}
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <Globe className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl text-gray-800">Recent Visa Applications</CardTitle>
                    <CardDescription>Latest visa applications</CardDescription>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/agency/visa')}
                  className="flex items-center gap-2"
                >
                  View All
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {recentVisaApplications.length === 0 ? (
                <div className="text-center py-8">
                  <Globe className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 mb-4">No visa applications found</p>
                  <Button
                    onClick={() => navigate('/agency/visa/apply')}
                    className="bg-ocean-blue hover:bg-ocean-blue-dark text-white"
                  >
                    Apply for Visa
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentVisaApplications.map((app) => (
                    <div
                      key={app.id}
                      className="p-4 border border-gray-200 rounded-lg hover:border-purple-300 transition-colors cursor-pointer"
                      onClick={() => navigate(`/agency/visa/${app.id}`)}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-semibold text-gray-900">
                              {app.country} - {app.visaType}
                            </span>
                            {getStatusBadge(app.status)}
                          </div>
                          <div className="space-y-1 text-sm text-gray-600">
                            {app.referenceNumber && (
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs">Ref: {app.referenceNumber}</span>
                              </div>
                            )}
                            {app.seafarer && (
                              <div className="flex items-center gap-2">
                                <User className="w-3 h-3" />
                                <span>
                                  {app.seafarer.firstName || app.seafarer.lastName
                                    ? [app.seafarer.firstName, app.seafarer.middleName, app.seafarer.lastName].filter(Boolean).join(' ')
                                    : app.seafarer.email || app.seafarer.uniqueId}
                                  {' '}({app.seafarer.uniqueId})
                                </span>
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <Calendar className="w-3 h-3" />
                              <span>Applied: {formatDate(app.applicationDate)}</span>
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/agency/visa/${app.id}`);
                          }}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
    </AgencyLayout>
  );
};

export default AgencyDashboardPage;

