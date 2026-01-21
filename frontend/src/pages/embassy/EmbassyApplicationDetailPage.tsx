import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import visaService, { type VisaApplication } from '@/services/visaService';
import embassyService from '@/services/embassyService';
import VisaStatusTimeline from '@/components/VisaStatusTimeline';
import RequiredDocumentsChecklist from '@/components/RequiredDocumentsChecklist';
import { getApiUrl } from '@/utils/apiConfig';
import {
  Loader2,
  ArrowLeft,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  User,
  Building2,
  Calendar,
  MapPin,
  Mail,
  Phone,
  Eye,
  Download,
} from 'lucide-react';

const EmbassyApplicationDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [application, setApplication] = useState<VisaApplication | null>(null);
  const [timelineData, setTimelineData] = useState<any>(null);
  const [documentsStatus, setDocumentsStatus] = useState<any>(null);
  const [status, setStatus] = useState<string>('');
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [complianceNotes, setComplianceNotes] = useState<string>('');
  const [expiryDate, setExpiryDate] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [uploadingBiometrics, setUploadingBiometrics] = useState(false);
  const [rejectionReasonType, setRejectionReasonType] = useState<string>('');
  const [complianceReasonType, setComplianceReasonType] = useState<string>('');
  const [validationProcessing, setValidationProcessing] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showComplianceModal, setShowComplianceModal] = useState(false);
  const [biometricsFiles, setBiometricsFiles] = useState<{
    photo?: File | null;
    signature?: File | null;
    fingerprint?: File | null;
  }>({});

  useEffect(() => {
    if (id) {
      fetchApplication();
    }
  }, [id]);

  const fetchApplication = async () => {
    try {
      setLoading(true);
      setError(null);
      const [appData, timelineData, docsData] = await Promise.all([
        visaService.getVisaApplicationById(id!),
        visaService.getVisaApplicationTimeline(id!),
        visaService.getRequiredDocumentsStatus(id!),
      ]);
      setApplication(appData.application);
      setTimelineData(timelineData);
      setDocumentsStatus(docsData);
      setStatus(appData.application.status);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load application');
    } finally {
      setLoading(false);
    }
  };

  const handleProcessApplication = async () => {
    if (!id) return;
    
    setProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      await embassyService.processApplication(id, {
        status,
        rejectionReason: status === 'REJECTED' ? rejectionReason : undefined,
        notes: status === 'COMPLIANCE' ? complianceNotes : undefined,
      });
      setSuccess('Application status updated successfully');
      await fetchApplication();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update application status');
    } finally {
      setProcessing(false);
    }
  };

  // Validate all documents and biometrics are present
  const validateApplication = (): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];

    // Check all required documents are uploaded
    if (!documentsStatus?.isValid) {
      errors.push('All required documents must be uploaded');
    }

    // Check biometrics if required
    if (application?.requiresBiometrics && !application.biometricsCollected) {
      errors.push('Biometrics must be collected and uploaded');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  };

  // Handle approve/validate button
  const handleApproveApplication = async () => {
    if (!id || !application) return;

    const validation = validateApplication();
    if (!validation.isValid) {
      setError(validation.errors.join(', '));
      return;
    }

    setValidationProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      await embassyService.processApplication(id, {
        status: 'APPROVED',
      });
      setSuccess('Visa application approved successfully');
      await fetchApplication();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to approve application');
    } finally {
      setValidationProcessing(false);
    }
  };

  // Handle reject button
  const handleRejectApplication = async () => {
    if (!id) return;

    if (!rejectionReasonType && !rejectionReason.trim()) {
      setError('Please select a rejection reason or provide a custom reason');
      return;
    }

    setValidationProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      const fullReason = rejectionReasonType 
        ? `${rejectionReasonType}${rejectionReason.trim() ? `: ${rejectionReason.trim()}` : ''}`
        : rejectionReason.trim();

      await embassyService.processApplication(id, {
        status: 'REJECTED',
        rejectionReason: fullReason,
      });
      setSuccess('Application rejected successfully');
      setShowRejectModal(false);
      setRejectionReasonType('');
      setRejectionReason('');
      await fetchApplication();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to reject application');
    } finally {
      setValidationProcessing(false);
    }
  };

  // Handle compliance button
  const handleComplianceApplication = async () => {
    if (!id) return;

    if (!complianceReasonType && !complianceNotes.trim()) {
      setError('Please select a compliance reason or provide compliance notes');
      return;
    }

    setValidationProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      const fullNotes = complianceReasonType 
        ? `${complianceReasonType}${complianceNotes.trim() ? `: ${complianceNotes.trim()}` : ''}`
        : complianceNotes.trim();

      await embassyService.processApplication(id, {
        status: 'COMPLIANCE',
        notes: fullNotes,
      });
      setSuccess('Application marked for compliance');
      setShowComplianceModal(false);
      setComplianceReasonType('');
      setComplianceNotes('');
      await fetchApplication();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to mark application for compliance');
    } finally {
      setValidationProcessing(false);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateString?: string, timeString?: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    const dateStr = date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    return timeString ? `${dateStr} at ${timeString}` : dateStr;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-green-100 p-8 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-green-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading application details...</p>
        </div>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-green-100 p-8">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardContent className="pt-6">
              <p className="text-red-600">Application not found</p>
              <Button onClick={() => navigate('/embassy/dashboard')} className="mt-4">
                Back to Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-green-100 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <Button onClick={() => navigate('/embassy/dashboard')} variant="outline" className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>

        {/* Application Header */}
        <Card className="shadow-lg">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl text-gray-800">
                  Visa Application Review
                </CardTitle>
                <CardDescription className="mt-2">
                  Reference: {application.referenceNumber || application.id}
                </CardDescription>
              </div>
              <div className={`px-3 py-1 rounded-full text-sm font-semibold ${
                application.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                application.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                application.status === 'UNDER_REVIEW' ? 'bg-yellow-100 text-yellow-800' :
                application.status === 'ISSUED' ? 'bg-green-100 text-green-800' :
                application.status === 'READY_FOR_PICKUP' ? 'bg-purple-100 text-purple-800' :
                application.status === 'PICKUP_IN_PROGRESS' ? 'bg-indigo-100 text-indigo-800' :
                application.status === 'PICKED_UP' ? 'bg-blue-100 text-blue-800' :
                application.status === 'AT_MANNING_AGENCY' ? 'bg-teal-100 text-teal-800' :
                application.status === 'COMPLIANCE' ? 'bg-orange-100 text-orange-800' :
                'bg-blue-100 text-blue-800'
              }`}>
                {application.status.replace(/_/g, ' ')}
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            {/* Application Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Country</h3>
                <p className="text-lg font-semibold text-gray-900">{application.country}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Visa Type</h3>
                <p className="text-lg font-semibold text-gray-900">{application.visaType}</p>
              </div>
              {application.travelDate && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Travel Date</h3>
                  <p className="text-lg font-semibold text-gray-900">{formatDate(application.travelDate)}</p>
                </div>
              )}
              {application.purpose && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Purpose</h3>
                  <p className="text-lg font-semibold text-gray-900">{application.purpose}</p>
                </div>
              )}
            </div>

            {/* Seafarer Information */}
            <div className="border-t pt-4">
              <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <User className="w-5 h-5" />
                Seafarer Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Name</p>
                  <p className="font-medium">{application.seafarer?.name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Unique ID</p>
                  <p className="font-medium">{application.seafarer?.uniqueId || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-medium">{application.seafarer?.email || 'N/A'}</p>
                </div>
              </div>
            </div>

            {/* Agency Information */}
            {application.agency && (
              <div className="border-t pt-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Building2 className="w-5 h-5" />
                  Manning Agency
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Company Name</p>
                    <p className="font-medium">{application.agency.companyName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Agency Code</p>
                    <p className="font-medium">{application.agency.agencyCode}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Appointment Information */}
            {application.appointmentSlot && (
              <div className="border-t pt-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Biometrics Appointment
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Scheduled Date & Time</p>
                    <p className="font-medium">
                      {formatDateTime(application.appointmentSlot.scheduledDate, application.appointmentSlot.scheduledTime)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Status</p>
                    <p className="font-medium">{application.appointmentSlot.status}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Biometrics Upload Section */}
            {application.requiresBiometrics && !application.biometricsCollected && 
              (application.status === 'BIOMETRICS_PENDING' || 
               (application.appointmentSlot && application.appointmentSlot.status === 'COMPLETED')) && (
              <div className="border-t pt-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Upload Biometrics
                </h3>
                <div className="space-y-4">
                  <p className="text-sm text-gray-600">
                    {application.status === 'BIOMETRICS_PENDING' 
                      ? 'Upload biometrics files (PDF or Image) collected during the biometrics collection.'
                      : 'Upload biometrics files (PDF or Image) collected during the appointment.'}
                  </p>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Photo (PDF or Image)
                      </label>
                      <Input
                        type="file"
                        accept=".pdf,image/jpeg,image/jpg,image/png,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setBiometricsFiles({ ...biometricsFiles, photo: file });
                          }
                        }}
                        className="w-full"
                      />
                      {biometricsFiles.photo && (
                        <p className="text-xs text-gray-500 mt-1">Selected: {biometricsFiles.photo.name}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Signature (PDF or Image)
                      </label>
                      <Input
                        type="file"
                        accept=".pdf,image/jpeg,image/jpg,image/png,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setBiometricsFiles({ ...biometricsFiles, signature: file });
                          }
                        }}
                        className="w-full"
                      />
                      {biometricsFiles.signature && (
                        <p className="text-xs text-gray-500 mt-1">Selected: {biometricsFiles.signature.name}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Fingerprint (PDF or Image)
                      </label>
                      <Input
                        type="file"
                        accept=".pdf,image/jpeg,image/jpg,image/png,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setBiometricsFiles({ ...biometricsFiles, fingerprint: file });
                          }
                        }}
                        className="w-full"
                      />
                      {biometricsFiles.fingerprint && (
                        <p className="text-xs text-gray-500 mt-1">Selected: {biometricsFiles.fingerprint.name}</p>
                      )}
                    </div>
                  </div>

                  <Button
                    onClick={async () => {
                      if (!id || !application.seafarerId) return;
                      
                      if (!biometricsFiles.photo && !biometricsFiles.signature && !biometricsFiles.fingerprint) {
                        setError('Please upload at least one biometrics file');
                        return;
                      }

                      setUploadingBiometrics(true);
                      setError(null);
                      setSuccess(null);

                      try {
                        await embassyService.uploadBiometrics(id, application.seafarerId, {
                          photo: biometricsFiles.photo || undefined,
                          signature: biometricsFiles.signature || undefined,
                          fingerprint: biometricsFiles.fingerprint || undefined,
                        });
                        setSuccess('Biometrics uploaded successfully');
                        setBiometricsFiles({});
                        await fetchApplication();
                        setTimeout(() => setSuccess(null), 3000);
                      } catch (err: any) {
                        setError(err.response?.data?.error || 'Failed to upload biometrics');
                      } finally {
                        setUploadingBiometrics(false);
                      }
                    }}
                    disabled={uploadingBiometrics || (!biometricsFiles.photo && !biometricsFiles.signature && !biometricsFiles.fingerprint)}
                    className="w-full"
                  >
                    {uploadingBiometrics ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        Uploading...
                      </>
                    ) : (
                      'Upload Biometrics'
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Biometrics Status */}
            {application.biometricsCollected && application.biometrics && (
              <div className="border-t pt-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  Biometrics Collected
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {application.biometrics.photoPath && (
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Photo</p>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const apiUrl = getApiUrl();
                            const baseUrl = apiUrl.replace('/api', '');
                            const url = application.biometrics?.photoPath?.startsWith('uploads/')
                              ? `${baseUrl}/${application.biometrics.photoPath}`
                              : `${baseUrl}/uploads/${application.biometrics?.photoPath}`;
                            window.open(url, '_blank');
                          }}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const apiUrl = getApiUrl();
                            const baseUrl = apiUrl.replace('/api', '');
                            const url = application.biometrics?.photoPath?.startsWith('uploads/')
                              ? `${baseUrl}/${application.biometrics.photoPath}`
                              : `${baseUrl}/uploads/${application.biometrics?.photoPath}`;
                            const link = document.createElement('a');
                            link.href = url;
                            link.download = 'biometrics-photo';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }}
                        >
                          <Download className="w-4 h-4 mr-1" />
                          Download
                        </Button>
                      </div>
                    </div>
                  )}
                  {application.biometrics.signaturePath && (
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Signature</p>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const apiUrl = getApiUrl();
                            const baseUrl = apiUrl.replace('/api', '');
                            const url = application.biometrics?.signaturePath?.startsWith('uploads/')
                              ? `${baseUrl}/${application.biometrics.signaturePath}`
                              : `${baseUrl}/uploads/${application.biometrics?.signaturePath}`;
                            window.open(url, '_blank');
                          }}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const apiUrl = getApiUrl();
                            const baseUrl = apiUrl.replace('/api', '');
                            const url = application.biometrics?.signaturePath?.startsWith('uploads/')
                              ? `${baseUrl}/${application.biometrics.signaturePath}`
                              : `${baseUrl}/uploads/${application.biometrics?.signaturePath}`;
                            const link = document.createElement('a');
                            link.href = url;
                            link.download = 'biometrics-signature';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }}
                        >
                          <Download className="w-4 h-4 mr-1" />
                          Download
                        </Button>
                      </div>
                    </div>
                  )}
                  {application.biometrics.fingerprintData && (
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Fingerprint</p>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const apiUrl = getApiUrl();
                            const baseUrl = apiUrl.replace('/api', '');
                            const url = application.biometrics?.fingerprintData?.startsWith('uploads/')
                              ? `${baseUrl}/${application.biometrics.fingerprintData}`
                              : `${baseUrl}/uploads/${application.biometrics?.fingerprintData}`;
                            window.open(url, '_blank');
                          }}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const apiUrl = getApiUrl();
                            const baseUrl = apiUrl.replace('/api', '');
                            const url = application.biometrics?.fingerprintData?.startsWith('uploads/')
                              ? `${baseUrl}/${application.biometrics.fingerprintData}`
                              : `${baseUrl}/uploads/${application.biometrics?.fingerprintData}`;
                            const link = document.createElement('a');
                            link.href = url;
                            link.download = 'biometrics-fingerprint';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }}
                        >
                          <Download className="w-4 h-4 mr-1" />
                          Download
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Timeline */}
        {timelineData && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Application Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <VisaStatusTimeline
                timeline={timelineData.timeline}
                currentStatus={timelineData.currentStatus}
                processingStatus={timelineData.processingStatus}
                nextSteps={timelineData.nextSteps}
              />
            </CardContent>
          </Card>
        )}

        {/* All Documents Section */}
        {documentsStatus && (
          <Card className="shadow-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-gray-600" />
                  <CardTitle>All Documents</CardTitle>
                </div>
                {documentsStatus.isValid && (
                  <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                    Complete
                  </span>
                )}
              </div>
              <CardDescription>
                Review all uploaded documents before processing the application
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RequiredDocumentsChecklist
                documents={documentsStatus.documents}
                isValid={documentsStatus.isValid}
                missing={documentsStatus.missing}
                unverified={documentsStatus.unverified}
                showDetails={true}
                allowDownload={true}
              />
            </CardContent>
          </Card>
        )}

        {/* Biometrics Required Warning */}
        {application.requiresBiometrics && !application.biometricsCollected && 
         ['SUBMITTED_TO_EMBASSY', 'UNDER_REVIEW', 'COMPLIANCE', 'BIOMETRICS_PENDING'].includes(application.status) && (
          <Card className="shadow-lg border-yellow-300 bg-yellow-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-yellow-800">
                <Clock className="w-5 h-5" />
                Biometrics Required
              </CardTitle>
              <CardDescription className="text-yellow-700">
                Biometrics must be uploaded before processing this application further
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-yellow-800">
                {application.status === 'BIOMETRICS_PENDING'
                  ? 'Please upload the biometrics collected during the biometrics collection above before proceeding.'
                  : application.appointmentSlot && application.appointmentSlot.status === 'COMPLETED' 
                    ? 'Please upload the biometrics collected during the appointment above before proceeding.'
                    : 'Please wait for the biometrics appointment to be completed and then upload the biometrics.'}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Status Update Section */}
        {['SUBMITTED_TO_EMBASSY', 'UNDER_REVIEW', 'COMPLIANCE'].includes(application.status) && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Process Application</CardTitle>
              <CardDescription>Update the status of this visa application</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                  {error}
                </div>
              )}
              {success && (
                <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
                  {success}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-2">New Status</label>
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    // Clear notes when status changes
                    setRejectionReason('');
                    setComplianceNotes('');
                  }}
                  className="w-full p-2 border rounded"
                  disabled={application.requiresBiometrics && !application.biometricsCollected && ['APPROVED', 'ISSUED', 'UNDER_REVIEW'].includes(status)}
                >
                  <option value="">Select status...</option>
                  <option 
                    value="APPROVED"
                    disabled={application.requiresBiometrics && !application.biometricsCollected}
                  >
                    Approve {application.requiresBiometrics && !application.biometricsCollected ? '(Biometrics Required)' : ''}
                  </option>
                  <option value="REJECTED">Reject</option>
                  <option value="COMPLIANCE">Mark for Compliance</option>
                  <option 
                    value="UNDER_REVIEW"
                    disabled={application.requiresBiometrics && !application.biometricsCollected}
                  >
                    Under Review {application.requiresBiometrics && !application.biometricsCollected ? '(Biometrics Required)' : ''}
                  </option>
                </select>
                {application.requiresBiometrics && !application.biometricsCollected && 
                 ['APPROVED', 'UNDER_REVIEW'].includes(status) && (
                  <p className="text-xs text-red-600 mt-1">
                    Biometrics must be uploaded before this status can be set
                  </p>
                )}
              </div>
              {status === 'REJECTED' && (
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Rejection Reason <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Enter reason for rejection (required)"
                    className="w-full p-2 border rounded min-h-[100px]"
                    required
                  />
                </div>
              )}
              {status === 'COMPLIANCE' && (
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Compliance Notes <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={complianceNotes}
                    onChange={(e) => setComplianceNotes(e.target.value)}
                    placeholder="Explain what documents or information need to be corrected or provided (required)"
                    className="w-full p-2 border rounded min-h-[120px]"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    This note will be sent to the manning agency to address the compliance issues.
                  </p>
                </div>
              )}
              {status === 'APPROVED' && (
                <div>
                  <label className="block text-sm font-medium mb-2">Expiry Date (Optional)</label>
                  <Input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full"
                  />
                </div>
              )}
              <Button
                onClick={handleProcessApplication}
                disabled={
                  !status || 
                  processing || 
                  (status === 'REJECTED' && !rejectionReason) ||
                  (status === 'COMPLIANCE' && !complianceNotes) ||
                  (application.requiresBiometrics && !application.biometricsCollected && ['APPROVED', 'ISSUED', 'UNDER_REVIEW'].includes(status))
                }
                className="w-full"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Processing...
                  </>
                ) : (
                  'Update Status'
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Validation and Action Section - Shows when biometrics are collected or not required */}
        {application && 
         (application.biometricsCollected || !application.requiresBiometrics) &&
         ['BIOMETRICS_COLLECTED', 'SUBMITTED_TO_EMBASSY', 'UNDER_REVIEW', 'COMPLIANCE'].includes(application.status) && (
          <Card className="shadow-lg border-2 border-blue-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                Validate & Process Application
              </CardTitle>
              <CardDescription>
                Review all documents and biometrics, then approve, reject, or mark for compliance
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                  {error}
                </div>
              )}
              {success && (
                <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
                  {success}
                </div>
              )}

              {/* Validation Summary */}
              <div className="p-4 bg-gray-50 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Documents Status:</span>
                  <span className={`text-sm font-semibold ${documentsStatus?.isValid ? 'text-green-600' : 'text-red-600'}`}>
                    {documentsStatus?.isValid ? '✓ All Documents Uploaded' : '✗ Missing Documents'}
                  </span>
                </div>
                {application.requiresBiometrics && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Biometrics Status:</span>
                    <span className={`text-sm font-semibold ${application.biometricsCollected ? 'text-green-600' : 'text-red-600'}`}>
                      {application.biometricsCollected ? '✓ Biometrics Collected' : '✗ Biometrics Missing'}
                    </span>
                  </div>
                )}
                {!application.requiresBiometrics && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Biometrics:</span>
                    <span className="text-sm font-semibold text-gray-600">Not Required</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Approve Button */}
                <Button
                  onClick={handleApproveApplication}
                  disabled={validationProcessing || !documentsStatus?.isValid || (application.requiresBiometrics && !application.biometricsCollected)}
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                >
                  {validationProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Approve Visa
                    </>
                  )}
                </Button>

                {/* Reject Button */}
                <Button
                  onClick={() => setShowRejectModal(true)}
                  disabled={validationProcessing}
                  variant="destructive"
                  className="w-full"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject
                </Button>

                {/* Compliance Button */}
                <Button
                  onClick={() => setShowComplianceModal(true)}
                  disabled={validationProcessing}
                  variant="outline"
                  className="w-full border-orange-500 text-orange-600 hover:bg-orange-50"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Mark for Compliance
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Ready for Pickup Section - Show when APPROVED or ISSUED */}
        {application && (application.status === 'APPROVED' || application.status === 'ISSUED') && application.status !== 'READY_FOR_PICKUP' && (
          <Card className="shadow-lg border-2 border-blue-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600" />
                Ready for Pickup
              </CardTitle>
              <CardDescription>
                Mark this visa as ready for pickup by the manning agency
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                  {error}
                </div>
              )}
              {success && (
                <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
                  {success}
                </div>
              )}
              <Button
                onClick={async () => {
                  if (!id) return;
                  setProcessing(true);
                  setError(null);
                  setSuccess(null);
                  try {
                    await embassyService.processApplication(id, {
                      status: 'READY_FOR_PICKUP',
                    });
                    setSuccess('Visa marked as ready for pickup');
                    await fetchApplication();
                    setTimeout(() => setSuccess(null), 3000);
                  } catch (err: any) {
                    setError(err.response?.data?.error || 'Failed to mark visa as ready for pickup');
                  } finally {
                    setProcessing(false);
                  }
                }}
                disabled={processing}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Processing...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Mark as Ready for Pickup
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Reject Modal */}
        {showRejectModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" onClick={() => setShowRejectModal(false)}>
            <Card className="shadow-lg border-2 border-red-200 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <CardHeader>
                <CardTitle className="text-red-600">Reject Visa Application</CardTitle>
                <CardDescription>Please provide a reason for rejection</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Rejection Reason <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={rejectionReasonType}
                    onChange={(e) => setRejectionReasonType(e.target.value)}
                    className="w-full p-2 border rounded mb-2"
                  >
                    <option value="">Select a reason...</option>
                    <option value="Documents do not meet embassy standards">Documents do not meet embassy standards</option>
                    <option value="Incorrect or incomplete files">Incorrect or incomplete files</option>
                    <option value="Missing required documents">Missing required documents</option>
                    <option value="Biometrics do not match">Biometrics do not match</option>
                    <option value="Application does not comply with visa requirements">Application does not comply with visa requirements</option>
                    <option value="Other">Other (specify below)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Additional Notes {rejectionReasonType === 'Other' && <span className="text-red-500">*</span>}
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder={rejectionReasonType === 'Other' ? 'Please provide details...' : 'Additional details (optional)'}
                    className="w-full p-2 border rounded min-h-[120px]"
                    required={rejectionReasonType === 'Other'}
                  />
                </div>
                <div className="flex gap-3 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowRejectModal(false);
                      setRejectionReasonType('');
                      setRejectionReason('');
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleRejectApplication}
                    disabled={validationProcessing || (!rejectionReasonType && !rejectionReason.trim()) || (rejectionReasonType === 'Other' && !rejectionReason.trim())}
                  >
                    {validationProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        Processing...
                      </>
                    ) : (
                      'Confirm Rejection'
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Compliance Modal */}
        {showComplianceModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" onClick={() => setShowComplianceModal(false)}>
            <Card className="shadow-lg border-2 border-orange-200 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <CardHeader>
                <CardTitle className="text-orange-600">Mark for Compliance</CardTitle>
                <CardDescription>Please specify what needs to be corrected or provided</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Compliance Reason <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={complianceReasonType}
                    onChange={(e) => setComplianceReasonType(e.target.value)}
                    className="w-full p-2 border rounded mb-2"
                  >
                    <option value="">Select a reason...</option>
                    <option value="Documents do not meet embassy standards">Documents do not meet embassy standards</option>
                    <option value="Incorrect or incomplete files">Incorrect or incomplete files</option>
                    <option value="Missing required documents">Missing required documents</option>
                    <option value="Documents need correction">Documents need correction</option>
                    <option value="Additional information required">Additional information required</option>
                    <option value="Other">Other (specify below)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Compliance Notes {complianceReasonType === 'Other' && <span className="text-red-500">*</span>}
                  </label>
                  <textarea
                    value={complianceNotes}
                    onChange={(e) => setComplianceNotes(e.target.value)}
                    placeholder={complianceReasonType === 'Other' ? 'Please provide details...' : 'Explain what needs to be corrected or provided (optional)'}
                    className="w-full p-2 border rounded min-h-[120px]"
                    required={complianceReasonType === 'Other'}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    This note will be sent to the manning agency to address the compliance issues.
                  </p>
                </div>
                <div className="flex gap-3 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowComplianceModal(false);
                      setComplianceReasonType('');
                      setComplianceNotes('');
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleComplianceApplication}
                    disabled={validationProcessing || (!complianceReasonType && !complianceNotes.trim()) || (complianceReasonType === 'Other' && !complianceNotes.trim())}
                    className="bg-orange-600 hover:bg-orange-700 text-white"
                  >
                    {validationProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        Processing...
                      </>
                    ) : (
                      'Confirm Compliance'
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmbassyApplicationDetailPage;

