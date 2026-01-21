import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import visaService, { type VisaApplication } from '@/services/visaService';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, Globe, Eye, CheckCircle, Clock, XCircle, AlertCircle, MapPin, Building2, Calendar, FileText, User, Mail, Phone, CalendarCheck, CalendarX, Package, Truck, Home } from 'lucide-react';

const SeafarerDashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [applications, setApplications] = useState<VisaApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] = useState<VisaApplication | null>(null);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const data = await visaService.getMyVisaApplications();
      setApplications(data.applications);
    } catch (error) {
      console.error('Failed to fetch visa applications:', error);
    } finally {
      setLoading(false);
    }
  };


  const getStatusColor = (status: string) => {
    const statusColors: Record<string, { bg: string; text: string }> = {
      DRAFT: { bg: 'bg-gray-100', text: 'text-gray-800' },
      PENDING_DOCUMENTS: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      DOCUMENTS_SUBMITTED: { bg: 'bg-blue-100', text: 'text-blue-800' },
      BIOMETRICS_PENDING: { bg: 'bg-orange-100', text: 'text-orange-800' },
      BIOMETRICS_COLLECTED: { bg: 'bg-green-100', text: 'text-green-800' },
      SUBMITTED_TO_EMBASSY: { bg: 'bg-indigo-100', text: 'text-indigo-800' },
      UNDER_REVIEW: { bg: 'bg-purple-100', text: 'text-purple-800' },
      COMPLIANCE: { bg: 'bg-orange-100', text: 'text-orange-800' },
      APPROVED: { bg: 'bg-green-100', text: 'text-green-800' },
      REJECTED: { bg: 'bg-red-100', text: 'text-red-800' },
      ISSUED: { bg: 'bg-green-100', text: 'text-green-800' },
      READY_FOR_PICKUP: { bg: 'bg-purple-100', text: 'text-purple-800' },
      PICKUP_IN_PROGRESS: { bg: 'bg-indigo-100', text: 'text-indigo-800' },
      PICKED_UP: { bg: 'bg-blue-100', text: 'text-blue-800' },
      AT_MANNING_AGENCY: { bg: 'bg-teal-100', text: 'text-teal-800' },
      COLLECTED: { bg: 'bg-green-100', text: 'text-green-800' },
      CANCELLED: { bg: 'bg-red-100', text: 'text-red-800' },
    };
    return statusColors[status] || { bg: 'bg-gray-100', text: 'text-gray-800' };
  };

  const getStatusIcon = (status: string) => {
    if (status === 'APPROVED' || status === 'ISSUED' || status === 'COLLECTED' || status === 'AT_MANNING_AGENCY') {
      return <CheckCircle className="w-5 h-5" />;
    }
    if (status === 'REJECTED' || status === 'CANCELLED') {
      return <XCircle className="w-5 h-5" />;
    }
    if (status.includes('PENDING') || status === 'UNDER_REVIEW' || status === 'COMPLIANCE') {
      return <Clock className="w-5 h-5" />;
    }
    return <AlertCircle className="w-5 h-5" />;
  };

  const handleViewDetails = (application: VisaApplication) => {
    setSelectedApplication(application);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-blue-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">My Visa Applications</h1>
              <p className="text-gray-600">Track the progress of your visa applications in real-time</p>
            </div>
            <Button 
              onClick={() => navigate('/profile')} 
              variant="outline"
              className="hidden md:flex"
            >
              <User className="w-4 h-4 mr-2" />
              View Profile
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : applications.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-12">
                <Globe className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No Visa Applications</h3>
                <p className="text-gray-600 mb-4">
                  You don't have any visa applications yet. Your manning agency will create applications for you.
                </p>
                <Button onClick={() => navigate('/profile')} variant="outline">
                  View Profile
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Applications List */}
            <div className="lg:col-span-1 space-y-4">
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-700 mb-2">
                  {applications.length} Application{applications.length !== 1 ? 's' : ''}
                </p>
              </div>
              {applications.map((app) => {
                const statusColor = getStatusColor(app.status);
                return (
                  <Card
                    key={app.id}
                    className={`cursor-pointer transition-all hover:shadow-lg border-2 ${
                      selectedApplication?.id === app.id 
                        ? 'ring-2 ring-blue-500 border-blue-300' 
                        : 'border-gray-200'
                    }`}
                    onClick={() => handleViewDetails(app)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-lg font-bold text-gray-900 truncate">{app.country}</CardTitle>
                          <CardDescription className="mt-1 text-sm">
                            {app.visaType} Visa
                          </CardDescription>
                        </div>
                        <div className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColor.bg} ${statusColor.text} flex items-center gap-1 flex-shrink-0`}>
                          {getStatusIcon(app.status)}
                          <span className="hidden sm:inline">{app.status.replace(/_/g, ' ')}</span>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-2 text-sm">
                        {app.agency && (
                          <div className="flex items-center gap-2 text-gray-600">
                            <Building2 className="w-4 h-4 flex-shrink-0" />
                            <span className="truncate">{app.agency.companyName}</span>
                          </div>
                        )}
                        {app.embassy && (
                          <div className="flex items-center gap-2 text-gray-600">
                            <MapPin className="w-4 h-4 flex-shrink-0" />
                            <span className="truncate">{app.embassy.name}</span>
                          </div>
                        )}
                        {app.appointmentSlot && (
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="w-4 h-4 flex-shrink-0" />
                            <span className="text-xs">
                              {new Date(app.appointmentSlot.scheduledDate).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric'
                              })} at {app.appointmentSlot.scheduledTime}
                            </span>
                          </div>
                        )}
                        {app.referenceNumber && (
                          <div className="text-xs text-gray-500 mt-2 pt-2 border-t">
                            <strong>Ref:</strong> {app.referenceNumber}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Application Details */}
            <div className="lg:col-span-2">
              {selectedApplication ? (
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-2xl">
                            {selectedApplication.country} - {selectedApplication.visaType} Visa
                          </CardTitle>
                          <CardDescription className="mt-2">
                            {selectedApplication.referenceNumber && (
                              <>Reference: {selectedApplication.referenceNumber}</>
                            )}
                          </CardDescription>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(selectedApplication.status).bg} ${getStatusColor(selectedApplication.status).text} flex items-center gap-2`}>
                          {getStatusIcon(selectedApplication.status)}
                          {selectedApplication.status.replace(/_/g, ' ')}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Contact Information */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {selectedApplication.agency && (
                          <div className="p-4 bg-gray-50 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <Building2 className="w-5 h-5 text-blue-600" />
                              <p className="text-sm font-semibold text-gray-700">Manning Agency</p>
                            </div>
                            <p className="text-base font-medium text-gray-900">{selectedApplication.agency.companyName}</p>
                            <p className="text-xs text-gray-500 mt-1">Code: {selectedApplication.agency.agencyCode}</p>
                          </div>
                        )}
                        {selectedApplication.embassy && (
                          <div className="p-4 bg-gray-50 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <MapPin className="w-5 h-5 text-blue-600" />
                              <p className="text-sm font-semibold text-gray-700">Embassy</p>
                            </div>
                            <p className="text-base font-medium text-gray-900">{selectedApplication.embassy.name}</p>
                            <p className="text-xs text-gray-500 mt-1">{selectedApplication.embassy.country}</p>
                            {selectedApplication.embassy.address && (
                              <p className="text-xs text-gray-500 mt-1">{selectedApplication.embassy.address}</p>
                            )}
                            {selectedApplication.embassy.phone && (
                              <div className="flex items-center gap-1 mt-1">
                                <Phone className="w-3 h-3 text-gray-400" />
                                <p className="text-xs text-gray-500">{selectedApplication.embassy.phone}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Application Timeline - All Important Dates */}
                      <div className="border-t pt-4">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                          <CalendarCheck className="w-5 h-5 text-blue-600" />
                          Application Timeline & Important Dates
                        </h3>
                        <div className="space-y-3">
                          {selectedApplication.applicationDate && (
                            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                                  <FileText className="w-5 h-5 text-blue-600" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">Application Created</p>
                                  <p className="text-xs text-gray-500">Your visa application was created</p>
                                </div>
                              </div>
                              <p className="text-sm font-semibold text-gray-700">
                                {new Date(selectedApplication.applicationDate).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          )}

                          {selectedApplication.submittedAt && (
                            <div className="flex items-center justify-between p-3 bg-indigo-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                                  <Mail className="w-5 h-5 text-indigo-600" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">Submitted to Embassy</p>
                                  <p className="text-xs text-gray-500">Application was sent to embassy for review</p>
                                </div>
                              </div>
                              <p className="text-sm font-semibold text-gray-700">
                                {new Date(selectedApplication.submittedAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          )}

                          {selectedApplication.approvedAt && (
                            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                                  <CheckCircle className="w-5 h-5 text-green-600" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">Approved</p>
                                  <p className="text-xs text-gray-500">Visa application was approved by embassy</p>
                                </div>
                              </div>
                              <p className="text-sm font-semibold text-gray-700">
                                {new Date(selectedApplication.approvedAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          )}

                          {selectedApplication.issuedAt && (
                            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                                  <CheckCircle className="w-5 h-5 text-green-600" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">Visa Issued</p>
                                  <p className="text-xs text-gray-500">Visa was issued by embassy</p>
                                </div>
                              </div>
                              <p className="text-sm font-semibold text-gray-700">
                                {new Date(selectedApplication.issuedAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          )}

                          {(selectedApplication as any).pickedUpAt && (
                            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                                  <Truck className="w-5 h-5 text-blue-600" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">Picked Up from Embassy</p>
                                  <p className="text-xs text-gray-500">Visa was picked up by manning agency</p>
                                </div>
                              </div>
                              <p className="text-sm font-semibold text-gray-700">
                                {new Date((selectedApplication as any).pickedUpAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          )}

                          {(selectedApplication as any).receivedAtAgency && (
                            <div className="flex items-center justify-between p-3 bg-teal-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                                  <Home className="w-5 h-5 text-teal-600" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">Received at Manning Agency</p>
                                  <p className="text-xs text-gray-500">Visa is now at your manning agency</p>
                                </div>
                              </div>
                              <p className="text-sm font-semibold text-gray-700">
                                {new Date((selectedApplication as any).receivedAtAgency).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          )}

                          {selectedApplication.collectedAt && (
                            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                                  <Package className="w-5 h-5 text-green-600" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">Collected</p>
                                  <p className="text-xs text-gray-500">You have collected your visa</p>
                                </div>
                              </div>
                              <p className="text-sm font-semibold text-gray-700">
                                {new Date(selectedApplication.collectedAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          )}

                          {selectedApplication.travelDate && (
                            <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                                  <Calendar className="w-5 h-5 text-purple-600" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">Planned Travel Date</p>
                                  <p className="text-xs text-gray-500">Your intended travel date</p>
                                </div>
                              </div>
                              <p className="text-sm font-semibold text-gray-700">
                                {new Date(selectedApplication.travelDate).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric'
                                })}
                              </p>
                            </div>
                          )}

                          {selectedApplication.expiryDate && (
                            <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                                  <CalendarX className="w-5 h-5 text-orange-600" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-900">Visa Expiry Date</p>
                                  <p className="text-xs text-gray-500">Your visa expires on this date</p>
                                </div>
                              </div>
                              <p className="text-sm font-semibold text-gray-700">
                                {new Date(selectedApplication.expiryDate).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric'
                                })}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Appointment Information */}
                      {selectedApplication.appointmentSlot && (
                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="flex items-center gap-2 mb-3">
                            <Calendar className="w-5 h-5 text-blue-600" />
                            <p className="text-sm font-semibold text-blue-900">Biometrics Appointment</p>
                          </div>
                          <div className="space-y-2">
                            <p className="text-sm text-blue-800">
                              <strong>Date:</strong> {new Date(selectedApplication.appointmentSlot.scheduledDate).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                              })}
                            </p>
                            <p className="text-sm text-blue-800">
                              <strong>Time:</strong> {selectedApplication.appointmentSlot.scheduledTime}
                            </p>
                            <p className="text-xs text-blue-600 mt-2">
                              <strong>Status:</strong> {selectedApplication.appointmentSlot.status}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Biometrics Information */}
                      {selectedApplication.biometrics && (
                        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                          <div className="flex items-center gap-2 mb-3">
                            <User className="w-5 h-5 text-green-600" />
                            <p className="text-sm font-semibold text-green-900">Biometrics Information</p>
                          </div>
                          <div className="space-y-2">
                            <p className="text-sm text-green-800">
                              <strong>Collected:</strong> {new Date(selectedApplication.biometrics.collectedAt).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                              })}
                            </p>
                            <p className="text-sm text-green-800">
                              <strong>Expires:</strong> {new Date(selectedApplication.biometrics.expiresAt).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                              })}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Rejection Reason */}
                      {selectedApplication.rejectionReason && (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                          <div className="flex items-center gap-2 mb-3">
                            <XCircle className="w-5 h-5 text-red-600" />
                            <p className="text-sm font-semibold text-red-900">Rejection Reason</p>
                          </div>
                          <p className="text-sm text-red-800">{selectedApplication.rejectionReason}</p>
                        </div>
                      )}

                      {/* Compliance Notes */}
                      {selectedApplication.notes && (
                        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                          <div className="flex items-center gap-2 mb-3">
                            <AlertCircle className="w-5 h-5 text-yellow-600" />
                            <p className="text-sm font-semibold text-yellow-900">Important Notes</p>
                          </div>
                          <p className="text-sm text-yellow-800">{selectedApplication.notes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center py-12">
                      <Eye className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">Select an Application</h3>
                      <p className="text-gray-600">
                        Click on a visa application from the list to view its details and track its progress.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SeafarerDashboardPage;
