import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import adminService from '@/services/adminService';
import type { DetailedAgency } from '@/services/adminService';
import { ArrowLeft, Mail, Building2, FileText, Briefcase, Users, CheckCircle, XCircle, Download, Eye } from 'lucide-react';
import { getApiUrl } from '@/utils/apiConfig';

const AgencyDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [agency, setAgency] = useState<DetailedAgency | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchAgency();
    }
  }, [id]);

  const fetchAgency = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await adminService.getAgencyById(id);
      setAgency(data.agency);
    } catch (error: any) {
      console.error('Failed to fetch agency:', error);
      alert(error.response?.data?.error || 'Failed to load agency details');
      navigate('/admin/agencies');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { bg: string; text: string }> = {
      VERIFIED: { bg: 'bg-green-100', text: 'text-green-800' },
      PENDING: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      REJECTED: { bg: 'bg-red-100', text: 'text-red-800' },
      EMPLOYED: { bg: 'bg-blue-100', text: 'text-blue-800' },
      UNEMPLOYED: { bg: 'bg-gray-100', text: 'text-gray-800' },
      PENDING_CONFIRMATION: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
    };
    const config = statusConfig[status] || { bg: 'bg-gray-100', text: 'text-gray-800' };
    return (
      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${config.bg} ${config.text}`}>
        {status.replace('_', ' ')}
      </span>
    );
  };

  const downloadDocument = (filePath: string, fileName: string) => {
    const apiUrl = getApiUrl();
    // Extract filename from path (filePath might be full path or just filename)
    const filename = filePath.split('/').pop() || filePath;
    // Remove /api from the end of the URL and add /uploads
    const baseUrl = apiUrl.replace('/api', '');
    const url = `${baseUrl}/uploads/${filename}`;
    
    // Open in new tab for download (simpler approach)
    window.open(url, '_blank');
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="text-4xl mb-4 animate-pulse">🌊</div>
            <p className="text-gray-600">Loading agency details...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!agency) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <p className="text-gray-600 mb-4">Agency not found</p>
            <Button onClick={() => navigate('/admin/agencies')}>Back to Agencies</Button>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/admin/agencies')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Agency Details</h1>
              <p className="text-gray-600 mt-1">Manning agency account information</p>
            </div>
          </div>
        </div>

        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Basic Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-sm font-medium text-gray-500">Email</label>
                <div className="mt-1 flex items-center gap-2">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-900">{agency.email}</span>
                  {agency.emailVerified ? (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-yellow-600" />
                  )}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Email Status</label>
                <div className="mt-1">
                  {agency.emailVerified ? (
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                      Verified
                    </span>
                  ) : (
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                      Pending Verification
                    </span>
                  )}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Company Name</label>
                <div className="mt-1 text-gray-900">{agency.companyName}</div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Agency Code</label>
                <div className="mt-1 font-mono text-gray-900">{agency.agencyCode}</div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Account Created</label>
                <div className="mt-1 text-gray-900">{formatDate(agency.createdAt)}</div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Statistics</label>
                <div className="mt-1 space-y-1">
                  <div className="text-sm text-gray-900">
                    <Users className="h-4 w-4 inline mr-1" />
                    Employed Seafarers: {agency._count?.employedSeafarers || 0}
                  </div>
                  <div className="text-sm text-gray-900">
                    <FileText className="h-4 w-4 inline mr-1" />
                    Documents: {agency._count?.documents || 0}
                  </div>
                  <div className="text-sm text-gray-900">
                    <Briefcase className="h-4 w-4 inline mr-1" />
                    Confirmations: {agency._count?.employmentConfirmations || 0}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Documents */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Documents ({agency.documents?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!agency.documents || agency.documents.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No documents uploaded</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        File Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Size
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Uploaded
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {agency.documents.map((doc) => (
                      <tr key={doc.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {doc.type.replace('_', ' ')}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">{doc.fileName}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatFileSize(doc.fileSize)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(doc.verificationStatus)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(doc.uploadedAt)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => downloadDocument(doc.filePath, doc.fileName)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Employed Seafarers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Employed Seafarers ({agency.employedSeafarers?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!agency.employedSeafarers || agency.employedSeafarers.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No seafarers currently employed</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Unique ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Employment Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {agency.employedSeafarers.map((seafarer) => (
                      <tr key={seafarer.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                           {[seafarer.firstName, seafarer.middleName, seafarer.lastName].filter(Boolean).join(' ') || seafarer.firstName || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {seafarer.email}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                          {seafarer.uniqueId}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(seafarer.employmentStatus)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/admin/users/${seafarer.id}`)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Employment Confirmations */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              Employment Confirmations ({agency.employmentConfirmations?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!agency.employmentConfirmations || agency.employmentConfirmations.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No employment confirmations</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Seafarer
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Unique ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Notes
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
                    {agency.employmentConfirmations.map((confirmation) => (
                      <tr key={confirmation.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {confirmation.seafarer?.name || confirmation.seafarer?.email || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                          {confirmation.seafarer?.uniqueId || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(confirmation.status)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {confirmation.notes || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(confirmation.createdAt)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          {confirmation.seafarer?.id && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/admin/users/${confirmation.seafarer?.id}`)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AgencyDetailPage;

