import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import AgencyLayout from '@/components/AgencyLayout';
import employmentService from '@/services/employmentService';
import type { Seafarer } from '@/services/employmentService';
import visaService, { type VisaApplication, type BiometricsStatus } from '@/services/visaService';
import RequiredDocumentsChecklist from '@/components/RequiredDocumentsChecklist';
import { 
  ArrowLeft, 
  User, 
  Mail, 
  Calendar, 
  MapPin, 
  BookOpen, 
  GraduationCap, 
  FileCheck, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Loader2,
  Briefcase,
  Building2,
  Eye,
  Download,
  Upload,
  Fingerprint,
  Globe,
  Clock
} from 'lucide-react';
import { getApiUrl } from '@/utils/apiConfig';
import { Input } from '@/components/ui/input';

const SeafarerOverviewPage = () => {
  const navigate = useNavigate();
  const { uniqueId } = useParams<{ uniqueId: string }>();
  const [loading, setLoading] = useState(true);
  const [seafarer, setSeafarer] = useState<Seafarer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadType, setUploadType] = useState<string | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [updatingRank, setUpdatingRank] = useState(false);
  const [rankValue, setRankValue] = useState<string>('');
  const [visaApplications, setVisaApplications] = useState<VisaApplication[]>([]);
  const [biometricsStatus, setBiometricsStatus] = useState<BiometricsStatus | null>(null);
  const [loadingVisa, setLoadingVisa] = useState(false);
  const [visaApplicationDetails, setVisaApplicationDetails] = useState<Map<string, any>>(new Map());

  useEffect(() => {
    const fetchSeafarer = async () => {
      if (!uniqueId) {
        setError('Invalid seafarer ID');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const response = await employmentService.searchSeafarerByUniqueId(uniqueId);
        setSeafarer(response.seafarer);
        setRankValue(response.seafarer.rank || 'CADETS');
        
        // Load visa applications and biometrics status
        if (response.seafarer.id) {
          try {
            setLoadingVisa(true);
            const [visaData, biometricsData] = await Promise.all([
              visaService.getVisaApplicationsBySeafarer(response.seafarer.id),
              visaService.checkBiometricsStatus(response.seafarer.id),
            ]);
            setVisaApplications(visaData.applications);
            setBiometricsStatus(biometricsData);

            // Load timeline and document status for each application
            const detailsMap = new Map();
            for (const app of visaData.applications) {
              try {
                const [timeline, docs] = await Promise.all([
                  visaService.getVisaApplicationTimeline(app.id),
                  visaService.getRequiredDocumentsStatus(app.id),
                ]);
                detailsMap.set(app.id, { timeline, documentStatus: docs, processingStatus: timeline.processingStatus });
              } catch (err) {
                console.error(`Failed to load details for application ${app.id}:`, err);
              }
            }
            setVisaApplicationDetails(detailsMap);
          } catch (visaErr) {
            console.error('Failed to load visa data:', visaErr);
          } finally {
            setLoadingVisa(false);
          }
        }
      } catch (err: any) {
        if (err.response?.status === 404) {
          setError('Seafarer not found');
        } else {
          setError(err.response?.data?.error || 'Failed to load seafarer details');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchSeafarer();
  }, [uniqueId]);

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getEmploymentStatusBadge = (status: string) => {
    const statusClasses = {
      EMPLOYED: 'bg-blue-100 text-blue-800',
      PENDING_CONFIRMATION: 'bg-yellow-100 text-yellow-800',
      UNEMPLOYED: 'bg-gray-100 text-gray-800',
    };
    return statusClasses[status as keyof typeof statusClasses] || statusClasses.UNEMPLOYED;
  };


  const getDocumentUrl = (filePath: string) => {
    // filePath from multer is like "./uploads/filename.pdf" or "uploads/filename.pdf"
    // We need to extract just the filename and construct the full URL
    const apiUrl = getApiUrl();
    // Remove /api from the end if present
    const baseUrl = apiUrl.replace('/api', '');
    // Extract filename from path (handles both "./uploads/file.pdf" and "uploads/file.pdf")
    const fileName = filePath.split('/').pop() || filePath.split('\\').pop() || filePath;
    return `${baseUrl}/uploads/${fileName}`;
  };

  const handleViewDocument = (filePath: string, fileName: string) => {
    const url = getDocumentUrl(filePath);
    window.open(url, '_blank');
  };

  const handleDownloadDocument = (filePath: string, fileName: string) => {
    const url = getDocumentUrl(filePath);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUploadFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (file.type !== 'application/pdf') {
        setError('Only PDF files are allowed');
        e.target.value = '';
        return;
      }
      
      // Validate file size (5MB limit)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        setError('File size must be less than 5MB');
        e.target.value = '';
        return;
      }
      
      setUploadFile(file);
      setUploadType(type);
      setError(null);
    }
  };

  const handleUploadDocument = async () => {
    if (!uploadFile || !uploadType || !uniqueId) {
      setError('Please select a file to upload');
      return;
    }

    setError(null);
    setUploading(true);

    try {
      await employmentService.uploadDocumentForSeafarer(uniqueId, uploadFile, uploadType);
      setSuccess('Document uploaded successfully!');
      setUploadFile(null);
      setUploadType(null);
      
      // Clear file input
      const fileInputs = document.querySelectorAll('input[type="file"]');
      fileInputs.forEach((input: any) => {
        input.value = '';
      });
      
      // Reload seafarer data
      const response = await employmentService.searchSeafarerByUniqueId(uniqueId);
      setSeafarer(response.seafarer);
      
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  const handleRankUpdate = async () => {
    if (!uniqueId || !rankValue) {
      setError('Please select a rank');
      return;
    }

    setError(null);
    setUpdatingRank(true);

    try {
      await employmentService.updateSeafarerRank(uniqueId, rankValue as 'CADETS' | 'MESSMAN' | 'GALLEY' | 'MOTORMAN');
      setSuccess('Rank updated successfully!');
      
      // Reload seafarer data
      const response = await employmentService.searchSeafarerByUniqueId(uniqueId);
      setSeafarer(response.seafarer);
      
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update rank');
    } finally {
      setUpdatingRank(false);
    }
  };

  if (loading) {
    return (
      <AgencyLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-ocean-blue" />
            <p className="text-ocean-blue font-medium">Loading seafarer details...</p>
          </div>
        </div>
      </AgencyLayout>
    );
  }

  if (error || !seafarer) {
    return (
      <AgencyLayout>
        <Card className="shadow-lg">
          <CardContent className="py-12">
            <div className="text-center">
              <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
              <p className="text-gray-800 text-lg font-semibold mb-2">{error || 'Seafarer not found'}</p>
              <Button
                onClick={() => navigate('/agency/validate-seafarer')}
                className="mt-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Search
              </Button>
            </div>
          </CardContent>
        </Card>
      </AgencyLayout>
    );
  }

  return (
    <AgencyLayout>
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <Button
              onClick={() => navigate('/agency/validate-seafarer')}
              variant="outline"
              className="mb-4"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Search
            </Button>
            <h1 className="text-4xl font-bold text-gray-800 mb-2">Seafarer Overview</h1>
            <p className="text-gray-600">Complete profile and document information</p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Profile Information */}
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <User className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Profile Information</CardTitle>
                  <CardDescription>Basic seafarer details</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-sm font-medium text-gray-500 flex items-center gap-2 mb-1">
                    <User className="w-4 h-4" />
                    Full Name
                  </label>
                  <p className="text-gray-900 font-medium">
                    {[seafarer.firstName, seafarer.middleName, seafarer.lastName].filter(Boolean).join(' ') || seafarer.firstName || seafarer.email || seafarer.uniqueId}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500 flex items-center gap-2 mb-1">
                    <Mail className="w-4 h-4" />
                    Email Address
                  </label>
                  <p className="text-gray-900 font-medium">{seafarer.email}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500 flex items-center gap-2 mb-1">
                    <Calendar className="w-4 h-4" />
                    Date of Birth
                  </label>
                  <p className="text-gray-900">{formatDate(seafarer.birthday)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500 flex items-center gap-2 mb-1">
                    <MapPin className="w-4 h-4" />
                    Address
                  </label>
                  <p className="text-gray-900">{seafarer.address || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500 mb-1">Unique ID</label>
                  <p className="text-gray-900 font-mono">{seafarer.uniqueId}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500 mb-1">Email Verified</label>
                  <div>
                    {seafarer.emailVerified ? (
                      <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800 flex items-center gap-1 w-fit">
                        <CheckCircle className="w-3 h-3" />
                        Verified
                      </span>
                    ) : (
                      <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800 flex items-center gap-1 w-fit">
                        <XCircle className="w-3 h-3" />
                        Pending
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500 mb-1">Rank</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={rankValue}
                      onChange={(e) => setRankValue(e.target.value)}
                      disabled={updatingRank}
                      className="flex h-10 w-full max-w-xs rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="CADETS">Cadets</option>
                      <option value="MESSMAN">Messman</option>
                      <option value="GALLEY">Galley</option>
                      <option value="MOTORMAN">Motorman</option>
                    </select>
                    <Button
                      onClick={handleRankUpdate}
                      disabled={updatingRank || rankValue === seafarer.rank}
                      size="sm"
                      className="bg-ocean-blue hover:bg-ocean-blue-dark text-white"
                    >
                      {updatingRank ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        'Update'
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Employment Information */}
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-yellow-50 to-amber-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Briefcase className="w-5 h-5 text-yellow-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Employment Information</CardTitle>
                  <CardDescription>Current employment status and employer details</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-sm font-medium text-gray-500 mb-1">Employment Status</label>
                  <div>
                    <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getEmploymentStatusBadge(seafarer.employmentStatus)}`}>
                      {seafarer.employmentStatus}
                    </span>
                  </div>
                </div>
                {seafarer.currentEmployer && (
                  <div>
                    <label className="text-sm font-medium text-gray-500 flex items-center gap-2 mb-1">
                      <Building2 className="w-4 h-4" />
                      Current Employer
                    </label>
                    <div>
                      <p className="text-gray-900 font-medium">{seafarer.currentEmployer.companyName}</p>
                      <p className="text-gray-600 text-sm">Agency Code: {seafarer.currentEmployer.agencyCode}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Employment History */}
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <Clock className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Employment History</CardTitle>
                  <CardDescription>Complete employment records with manning agencies</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {seafarer.employmentConfirmations && seafarer.employmentConfirmations.length > 0 ? (
                <div className="space-y-4">
                  {seafarer.employmentConfirmations
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                    .map((employment) => (
                      <div
                        key={employment.id}
                        className="p-5 bg-gradient-to-r from-white to-gray-50 border-2 border-gray-200 rounded-lg hover:border-emerald-300 transition-colors shadow-sm"
                      >
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <div className="p-2 bg-emerald-100 rounded-lg">
                                <Building2 className="w-5 h-5 text-emerald-600" />
                              </div>
                              <div>
                                <h3 className="text-lg font-semibold text-gray-800">
                                  {employment.agency?.companyName || 'Unknown Agency'}
                                </h3>
                                {employment.agency?.agencyCode && (
                                  <p className="text-sm text-gray-500">Agency Code: {employment.agency.agencyCode}</p>
                                )}
                              </div>
                            </div>
                            <div className="ml-12 space-y-2">
                              <div className="flex items-center gap-2">
                                <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                                  employment.status === 'EMPLOYED'
                                    ? 'bg-green-100 text-green-700'
                                    : employment.status === 'PENDING_CONFIRMATION'
                                    ? 'bg-yellow-100 text-yellow-700'
                                    : 'bg-gray-100 text-gray-700'
                                }`}>
                                  {employment.status === 'EMPLOYED' ? 'Employed' : 
                                   employment.status === 'PENDING_CONFIRMATION' ? 'Pending' : 
                                   'Unemployed'}
                                </span>
                              </div>
                              {employment.confirmedAt && (
                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                  <Calendar className="w-4 h-4" />
                                  <span>Confirmed: {formatDate(employment.confirmedAt)}</span>
                                </div>
                              )}
                              {employment.notes && (
                                <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                  <p className="text-xs text-blue-700">
                                    <strong>Note:</strong> {employment.notes}
                                  </p>
                                </div>
                              )}
                              <div className="flex items-center gap-2 text-xs text-gray-500 mt-2">
                                <Clock className="w-3 h-3" />
                                <span>Record created: {formatDate(employment.createdAt)}</span>
                                {employment.updatedAt && employment.updatedAt !== employment.createdAt && (
                                  <span>• Updated: {formatDate(employment.updatedAt)}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">No employment history found</p>
                  <p className="text-gray-400 text-xs mt-1">Employment records will appear here once the seafarer is hired by a manning agency</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Seaman's Book Details */}
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <BookOpen className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Seaman's Book Details</CardTitle>
                  <CardDescription>Seafarer's Record Book and seaman's book information</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-sm font-medium text-gray-500 mb-1">Seaman's Book Number</label>
                  <p className="text-gray-900">{seafarer.seamanBookNumber || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500 mb-1">Issuing Authority</label>
                  <p className="text-gray-900">{seafarer.seamanBookIssuingAuthority || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500 mb-1">Issue Date</label>
                  <p className="text-gray-900">{formatDate(seafarer.seamanBookIssueDate)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500 mb-1">Expiry Date</label>
                  <p className="text-gray-900">{formatDate(seafarer.seamanBookExpiryDate)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Documents */}
          <Card className="shadow-lg" id="documents">
            <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <FileCheck className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl text-gray-800">Documents</CardTitle>
                    <CardDescription>Passport and Seafarer's Record Book documents</CardDescription>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              {/* Upload Section */}
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Upload Documents for Seafarer
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Passport Upload */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Passport</label>
                    <div className="flex gap-2">
                      <label className="flex-1 cursor-pointer">
                        <span className="inline-flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                          {uploadType === 'PASSPORT' && uploadFile ? uploadFile.name : 'Select PDF'}
                        </span>
                        <Input
                          type="file"
                          accept="application/pdf"
                          onChange={(e) => handleUploadFileChange(e, 'PASSPORT')}
                          disabled={uploading}
                          className="hidden"
                        />
                      </label>
                      <Button
                        onClick={() => {
                          if (uploadType === 'PASSPORT' && uploadFile) {
                            handleUploadDocument();
                          }
                        }}
                        disabled={uploading || uploadType !== 'PASSPORT' || !uploadFile}
                        size="sm"
                        className="bg-ocean-blue hover:bg-ocean-blue-dark text-white"
                      >
                        {uploading && uploadType === 'PASSPORT' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Seafarer's Record Book Upload */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Seafarer's Record Book</label>
                    <div className="flex gap-2">
                      <label className="flex-1 cursor-pointer">
                        <span className="inline-flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                          {uploadType === 'SEAFARERS_RECORD_BOOK' && uploadFile ? uploadFile.name : 'Select PDF'}
                        </span>
                        <Input
                          type="file"
                          accept="application/pdf"
                          onChange={(e) => handleUploadFileChange(e, 'SEAFARERS_RECORD_BOOK')}
                          disabled={uploading}
                          className="hidden"
                        />
                      </label>
                      <Button
                        onClick={() => {
                          if (uploadType === 'SEAFARERS_RECORD_BOOK' && uploadFile) {
                            handleUploadDocument();
                          }
                        }}
                        disabled={uploading || uploadType !== 'SEAFARERS_RECORD_BOOK' || !uploadFile}
                        size="sm"
                        className="bg-ocean-blue hover:bg-ocean-blue-dark text-white"
                      >
                        {uploading && uploadType === 'SEAFARERS_RECORD_BOOK' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Required Documents Note */}
              {(() => {
                const hasPassport = seafarer.documents.some(d => d.type === 'PASSPORT');
                const hasRecordBook = seafarer.documents.some(d => d.type === 'SEAFARERS_RECORD_BOOK');
                const missingDocs: string[] = [];
                
                if (!hasPassport) missingDocs.push('Passport');
                if (!hasRecordBook) missingDocs.push('Seafarer\'s Record Book');
                
                if (missingDocs.length > 0) {
                  return (
                    <div className="p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded-r-lg">
                      <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm font-medium text-yellow-800 mb-1">
                            Required Documents Missing
                          </p>
                          <p className="text-sm text-yellow-700">
                            The following required document{missingDocs.length > 1 ? 's are' : ' is'} missing: <strong>{missingDocs.join(' and ')}</strong>. 
                            Please upload {missingDocs.length > 1 ? 'these documents' : 'this document'} to complete the seafarer's profile.
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              {/* Documents List */}
              {seafarer.documents.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No documents uploaded</p>
              ) : (
                <div className="space-y-4">
                  {seafarer.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <FileCheck className="w-5 h-5 text-gray-400" />
                            <h4 className="font-semibold text-gray-900">{doc.type}</h4>
                          </div>
                          <p className="text-sm text-gray-600 mb-1">
                            <strong>File:</strong> {doc.fileName}
                          </p>
                          <p className="text-xs text-gray-500 mb-2">
                            Uploaded: {formatDate(doc.uploadedAt)}
                          </p>
                          <p className="text-xs text-gray-500">
                            Size: {(doc.fileSize / 1024 / 1024).toFixed(2)} MB • Type: {doc.mimeType}
                          </p>
                        </div>
                        <div className="flex gap-2 flex-shrink-0">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewDocument(doc.filePath, doc.fileName)}
                            className="flex items-center gap-2"
                            title="View Document"
                          >
                            <Eye className="w-4 h-4" />
                            View
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadDocument(doc.filePath, doc.fileName)}
                            className="flex items-center gap-2"
                            title="Download Document"
                          >
                            <Download className="w-4 h-4" />
                            Download
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Biometrics Status */}
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-teal-50 to-cyan-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-100 rounded-lg">
                  <Fingerprint className="w-5 h-5 text-teal-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Biometrics Status</CardTitle>
                  <CardDescription>Biometric data collection and expiration</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {loadingVisa ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                </div>
              ) : biometricsStatus ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-700">Status</p>
                      <div className="mt-1">
                        {biometricsStatus.status === 'VALID' && (
                          <span className="px-3 py-1 text-sm font-semibold rounded-full bg-green-100 text-green-800 flex items-center gap-2 w-fit">
                            <CheckCircle className="w-4 h-4" />
                            Valid
                          </span>
                        )}
                        {biometricsStatus.status === 'EXPIRED' && (
                          <span className="px-3 py-1 text-sm font-semibold rounded-full bg-red-100 text-red-800 flex items-center gap-2 w-fit">
                            <XCircle className="w-4 h-4" />
                            Expired
                          </span>
                        )}
                        {biometricsStatus.status === 'EXPIRING_SOON' && (
                          <span className="px-3 py-1 text-sm font-semibold rounded-full bg-yellow-100 text-yellow-800 flex items-center gap-2 w-fit">
                            <AlertCircle className="w-4 h-4" />
                            Expiring Soon
                          </span>
                        )}
                        {biometricsStatus.status === 'MISSING' && (
                          <span className="px-3 py-1 text-sm font-semibold rounded-full bg-gray-100 text-gray-800 flex items-center gap-2 w-fit">
                            <XCircle className="w-4 h-4" />
                            Not Collected
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {biometricsStatus.expiresAt && (
                    <div>
                      <p className="text-sm font-medium text-gray-700">Expires At</p>
                      <p className="text-gray-900 mt-1">{formatDate(biometricsStatus.expiresAt)}</p>
                    </div>
                  )}
                  {biometricsStatus.collectedAt && (
                    <div>
                      <p className="text-sm font-medium text-gray-700">Collected At</p>
                      <p className="text-gray-900 mt-1">{formatDate(biometricsStatus.collectedAt)}</p>
                    </div>
                  )}
                  {biometricsStatus.daysUntilExpiration !== undefined && biometricsStatus.status === 'VALID' && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm text-blue-800">
                        Valid for {biometricsStatus.daysUntilExpiration} more day{biometricsStatus.daysUntilExpiration !== 1 ? 's' : ''}
                      </p>
                    </div>
                  )}
                  {biometricsStatus.needsCollection && (
                    <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm font-medium text-yellow-800 mb-1">
                            Biometrics Collection Required
                          </p>
                          <p className="text-sm text-yellow-700">
                            Biometrics will be collected during the visa application process. When you create a visa application, you'll be able to collect or update biometrics as part of the workflow. Valid biometrics are required before the visa application can be submitted to the embassy.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-gray-500">No biometrics data available</p>
              )}
            </CardContent>
          </Card>

          {/* Visa Applications */}
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-orange-50 to-amber-50 border-b">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <Globe className="w-5 h-5 text-orange-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl text-gray-800">Visa Applications</CardTitle>
                    <CardDescription>Track visa application status and progress</CardDescription>
                  </div>
                </div>
                <Button
                  onClick={() => navigate(`/agency/visa/apply?seafarerId=${seafarer.id}&seafarerUniqueId=${uniqueId}`)}
                  size="sm"
                  className="bg-ocean-blue hover:bg-ocean-blue-dark text-white"
                >
                  Apply for Visa
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {loadingVisa ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                </div>
              ) : visaApplications.length === 0 ? (
                <div className="text-center py-8">
                  <Globe className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 mb-4">No visa applications found</p>
                  <Button
                    onClick={() => navigate(`/agency/visa/apply?seafarerId=${seafarer.id}&seafarerUniqueId=${uniqueId}`)}
                    className="bg-ocean-blue hover:bg-ocean-blue-dark text-white"
                  >
                    Apply for Visa
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {visaApplications.map((app) => {
                    const details = visaApplicationDetails.get(app.id);
                    return (
                    <div key={app.id} className="p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h4 className="font-semibold text-gray-900">{app.country} - {app.visaType}</h4>
                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                              app.status === 'APPROVED' || app.status === 'ISSUED' ? 'bg-green-100 text-green-800' :
                              app.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                              app.status === 'UNDER_REVIEW' || app.status === 'SUBMITTED_TO_EMBASSY' ? 'bg-blue-100 text-blue-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                              {app.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                          {app.referenceNumber && (
                            <p className="text-sm text-gray-600 mb-1">
                              <strong>Reference:</strong> {app.referenceNumber}
                            </p>
                          )}
                          <p className="text-xs text-gray-500 mb-2">
                            Applied: {formatDate(app.applicationDate)}
                          </p>

                          {/* Processing Time Display */}
                          {details?.processingStatus?.isProcessing && (
                            <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-sm">
                              <p className="text-blue-800">
                                <strong>Processing:</strong> {details.processingStatus.daysRemaining > 0 
                                  ? `${details.processingStatus.daysRemaining} day${details.processingStatus.daysRemaining !== 1 ? 's' : ''} remaining`
                                  : 'Processing period completed'}
                              </p>
                            </div>
                          )}

                          {/* Document Status Summary */}
                          {details?.documentStatus && (
                            <div className="mt-2">
                              <RequiredDocumentsChecklist
                                documents={details.documentStatus.documents}
                                isValid={details.documentStatus.isValid}
                                missing={details.documentStatus.missing}
                                unverified={details.documentStatus.unverified}
                                showDetails={false}
                              />
                            </div>
                          )}

                          {app.embassy && (
                            <p className="text-sm text-gray-600 mb-1 mt-2">
                              <strong>Embassy:</strong> {app.embassy.name}
                            </p>
                          )}
                          {app.appointmentSlot && (
                            <div className="flex items-center gap-2 text-sm text-gray-600 mt-2">
                              <Clock className="w-4 h-4" />
                              <span>
                                Appointment: {formatDate(app.appointmentSlot.scheduledDate)} at {app.appointmentSlot.scheduledTime}
                              </span>
                            </div>
                          )}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/agency/visa/${app.id}`)}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          View
                        </Button>
                      </div>
                    </div>
                  );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Educational Background */}
          {seafarer.educationalBackground && (
            <Card className="shadow-lg">
              <CardHeader className="bg-gradient-to-r from-indigo-50 to-blue-50 border-b">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-100 rounded-lg">
                    <GraduationCap className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl text-gray-800">Educational Background</CardTitle>
                    <CardDescription>Qualifications and certifications</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="whitespace-pre-wrap text-gray-900">{seafarer.educationalBackground}</div>
              </CardContent>
            </Card>
          )}
        </div>
    </AgencyLayout>
  );
};

export default SeafarerOverviewPage;

