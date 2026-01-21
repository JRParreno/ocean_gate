import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AgencyLayout from '@/components/AgencyLayout';
import { useAuth } from '@/contexts/AuthContext';
import visaService, { type VisaApplication } from '@/services/visaService';
import biometricsService from '@/services/biometricsService';
import appointmentService, { type AppointmentSlot } from '@/services/appointmentService';
import employmentService, { type Seafarer } from '@/services/employmentService';
import type { Embassy } from '@/services/visaService';
import VisaStatusTimeline from '@/components/VisaStatusTimeline';
import RequiredDocumentsChecklist from '@/components/RequiredDocumentsChecklist';
import type { DocumentStatus } from '@/components/RequiredDocumentsChecklist';
import { Loader2, ArrowLeft, AlertCircle, CheckCircle, Upload, Calendar, Send, Clock, MapPin, Building2, XCircle } from 'lucide-react';

const VisaApplicationPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { id } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const seafarerId = searchParams.get('seafarerId'); // This is the database ID
  const seafarerUniqueIdParam = searchParams.get('seafarerUniqueId'); // This is the uniqueId for navigation
  
  const isEditMode = !!id;

  // Helper function to check if application is editable (not yet submitted to embassy)
  const isApplicationEditable = (
    status: string | undefined, 
    appointmentScheduled?: boolean, 
    submittedAt?: string | null
  ): boolean => {
    if (!status) return true; // New applications are editable
    
    // If application has been submitted (submittedAt is set), it cannot be edited
    // This ensures that even if biometrics are skipped and status might not be immediately updated,
    // once submitted, the application becomes non-editable
    if (submittedAt) return false;
    
    const nonEditableStatuses = [
      'SUBMITTED_TO_EMBASSY',
      'UNDER_REVIEW',
      'APPROVED',
      'REJECTED',
      'ISSUED',
      'COLLECTED',
      'CANCELLED'
    ];
    // If appointment is scheduled, application becomes non-editable
    if (appointmentScheduled) return false;
    // COMPLIANCE status allows editing so agency can fix issues
    if (status === 'COMPLIANCE') return true;
    return !nonEditableStatuses.includes(status);
  };

  const [loading, setLoading] = useState(false);
  const [loadingApplication, setLoadingApplication] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [biometricsStatus, setBiometricsStatus] = useState<any>(null);
  const [loadingBiometrics, setLoadingBiometrics] = useState(false);
  const [application, setApplication] = useState<VisaApplication | null>(null);
  const [seafarerUniqueId, setSeafarerUniqueId] = useState<string | null>(null);
  const [timelineData, setTimelineData] = useState<any>(null);
  const [documentsStatus, setDocumentsStatus] = useState<any>(null);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [showAppointmentScheduling, setShowAppointmentScheduling] = useState(false);
  const [availableEmbassies, setAvailableEmbassies] = useState<Embassy[]>([]);
  const [selectedEmbassy, setSelectedEmbassy] = useState<string>('');
  const [availableSlots, setAvailableSlots] = useState<AppointmentSlot[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [loadingEmbassies, setLoadingEmbassies] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingAppointment, setBookingAppointment] = useState(false);
  const [availabilityByDate, setAvailabilityByDate] = useState<Record<string, { total: number; booked: number; available: number; isFull: boolean }>>({});
  const [maxAppointmentsPerDay, setMaxAppointmentsPerDay] = useState<number>(10);
  const [success, setSuccess] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    country: '',
    visaType: 'WORK' as const,
    purpose: '',
    embassyId: '',
  });
  
  // File upload states
  const [contractFile, setContractFile] = useState<File | null>(null);
  const [guaranteeLetterFile, setGuaranteeLetterFile] = useState<File | null>(null);
  const [invitationLetterFile, setInvitationLetterFile] = useState<File | null>(null);
  const [passportPhotoFile, setPassportPhotoFile] = useState<File | null>(null);
  const [uploadingDocuments, setUploadingDocuments] = useState(false);
  
  // Track uploaded documents for display
  const [uploadedDocuments, setUploadedDocuments] = useState<{
    contract?: { fileName: string; filePath: string };
    guaranteeLetter?: { fileName: string; filePath: string };
    invitationLetter?: { fileName: string; filePath: string };
    passportPhoto?: { fileName: string; filePath: string };
  }>({});

  useEffect(() => {
    if (isEditMode && id) {
      const loadApplication = async () => {
        try {
          setLoadingApplication(true);
          const data = await visaService.getVisaApplicationById(id);
          setApplication(data.application);
          // Store seafarer uniqueId for navigation
          if (data.application.seafarer?.uniqueId) {
            setSeafarerUniqueId(data.application.seafarer.uniqueId);
          }
          // Populate form with existing data
          setFormData({
            country: data.application.country,
            visaType: data.application.visaType as any,
            purpose: data.application.purpose || '',
            embassyId: data.application.embassyId || '',
          });
          // Load available embassies for the country and visa type
          if (data.application.country && data.application.visaType) {
            try {
              const embassiesData = await visaService.getAvailableEmbassies(
                data.application.country,
                data.application.visaType
              );
              setAvailableEmbassies(embassiesData.embassies);
            } catch (err) {
              console.error('Failed to load embassies:', err);
            }
          }
          // Check biometrics for this seafarer
          if (data.application.seafarerId) {
            try {
              const status = await biometricsService.checkBiometricsStatus(data.application.seafarerId);
              setBiometricsStatus(status);
            } catch (err) {
              console.error('Failed to check biometrics status:', err);
            }
          }
          
          // Load existing documents for this visa application
          if (data.application.documents && Array.isArray(data.application.documents)) {
            const docs: typeof uploadedDocuments = {};
            data.application.documents.forEach((doc: any) => {
              if (doc.type === 'CONTRACT') {
                docs.contract = { fileName: doc.fileName, filePath: doc.filePath };
              } else if (doc.type === 'GUARANTEE_LETTER') {
                docs.guaranteeLetter = { fileName: doc.fileName, filePath: doc.filePath };
              } else if (doc.type === 'INVITATION_LETTER') {
                docs.invitationLetter = { fileName: doc.fileName, filePath: doc.filePath };
              } else if (doc.type === 'VISA_PHOTO') {
                docs.passportPhoto = { fileName: doc.fileName, filePath: doc.filePath };
              }
            });
            setUploadedDocuments(docs);
          }

          // Load timeline and document status for viewing
          try {
            setLoadingTimeline(true);
            const [timelineResponse, docsResponse] = await Promise.all([
              visaService.getVisaApplicationTimeline(id),
              visaService.getRequiredDocumentsStatus(id),
            ]);
            setTimelineData(timelineResponse);
            setDocumentsStatus(docsResponse);
          } catch (err) {
            console.error('Failed to load timeline/document status:', err);
          } finally {
            setLoadingTimeline(false);
          }
        } catch (err) {
          console.error('Failed to load application:', err);
          setError('Failed to load visa application');
        } finally {
          setLoadingApplication(false);
        }
      };
      loadApplication();
    } else if (seafarerId || seafarerUniqueIdParam) {
      const loadSeafarerData = async () => {
        try {
          setLoadingBiometrics(true);
          setLoadingTimeline(true);
          
          // If we have uniqueId, fetch seafarer data to get documents
          if (seafarerUniqueIdParam) {
            try {
              const seafarerResponse = await employmentService.searchSeafarerByUniqueId(seafarerUniqueIdParam);
              const seafarer = seafarerResponse.seafarer;
              setSeafarerUniqueId(seafarer.uniqueId);
              
              // Build documents status from seafarer documents
              const passportDoc = seafarer.documents.find(doc => doc.type === 'PASSPORT');
              const srbDoc = seafarer.documents.find(doc => doc.type === 'SEAFARERS_RECORD_BOOK');
              
              const documents: DocumentStatus[] = [
                {
                  type: 'PASSPORT',
                  uploaded: !!passportDoc,
                  verified: passportDoc?.verificationStatus === 'VERIFIED',
                  fileName: passportDoc?.fileName,
                  uploadedAt: passportDoc?.uploadedAt,
                  verifiedAt: passportDoc?.verifiedAt,
                  documentId: passportDoc?.id,
                },
                {
                  type: 'SEAFARERS_RECORD_BOOK',
                  uploaded: !!srbDoc,
                  verified: srbDoc?.verificationStatus === 'VERIFIED',
                  fileName: srbDoc?.fileName,
                  uploadedAt: srbDoc?.uploadedAt,
                  verifiedAt: srbDoc?.verifiedAt,
                  documentId: srbDoc?.id,
                },
              ];
              
              const isValid = documents.every(doc => doc.uploaded && doc.verified);
              const missing = documents.filter(doc => !doc.uploaded).map(doc => doc.type);
              const unverified = documents.filter(doc => doc.uploaded && !doc.verified).map(doc => doc.type);
              
              setDocumentsStatus({
                documents,
                isValid,
                missing,
                unverified,
              });
            } catch (err) {
              console.error('Failed to load seafarer data:', err);
            }
          }
          
          // Check biometrics status
          if (seafarerId) {
            try {
              const status = await biometricsService.checkBiometricsStatus(seafarerId);
              setBiometricsStatus(status);
            } catch (err) {
              console.error('Failed to check biometrics status:', err);
            }
          }
        } catch (err) {
          console.error('Failed to load seafarer data:', err);
        } finally {
          setLoadingBiometrics(false);
          setLoadingTimeline(false);
        }
      };
      loadSeafarerData();
    }
  }, [isEditMode, id, seafarerId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const currentSeafarerId = application?.seafarerId || seafarerId;
    if (!currentSeafarerId && !isEditMode) {
      setError('Seafarer ID is required');
      return;
    }

    // Validate required documents
    const hasContract = uploadedDocuments.contract || contractFile;
    const hasGuaranteeLetter = uploadedDocuments.guaranteeLetter || guaranteeLetterFile;
    const hasInvitationLetter = uploadedDocuments.invitationLetter || invitationLetterFile;
    const hasPassportPhoto = uploadedDocuments.passportPhoto || passportPhotoFile;

    if (!hasContract || !hasGuaranteeLetter || !hasInvitationLetter || !hasPassportPhoto) {
      setError('Please upload all required documents: Contract, Guarantee Letter, Invitation Letter, and Passport Photo');
      return;
    }

    // Validate embassy selection if biometrics are valid (no appointment needed)
    // When biometrics are valid, application can be submitted directly, so embassy is required
    if (!isEditMode && !biometricsStatus?.needsCollection && !formData.embassyId) {
      setError('Please select an embassy. Embassy selection is required when biometrics are valid and no appointment is needed.');
      return;
    }
    
    // Also validate embassy for edit mode if biometrics are valid and application hasn't been submitted
    if (isEditMode && application && !application.embassyId && !formData.embassyId) {
      // Check if biometrics are valid
      if (!application.requiresBiometrics && application.biometricsCollected) {
        setError('Please select an embassy. Embassy selection is required when biometrics are valid and no appointment is needed.');
        return;
      }
    }

    setLoading(true);
    setError(null);
    setUploadingDocuments(true);

    try {
      // Upload documents first
      let applicationId = id;
      
      if (isEditMode && id) {
        // Check if application is still editable
        if (application && !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt)) {
          setError('This application has been submitted to the embassy or has a scheduled appointment and cannot be edited. Please contact the embassy if you need to make changes.');
          setLoading(false);
          return;
        }
        // Update existing application
        await visaService.updateVisaApplication(id, {
          ...formData,
        });
        applicationId = id;

        // Upload documents if new files are selected
        if (contractFile) {
          await visaService.uploadVisaDocument(id, contractFile, 'CONTRACT');
        }
        if (guaranteeLetterFile) {
          await visaService.uploadVisaDocument(id, guaranteeLetterFile, 'GUARANTEE_LETTER');
        }
        if (invitationLetterFile) {
          await visaService.uploadVisaDocument(id, invitationLetterFile, 'INVITATION_LETTER');
        }
        if (passportPhotoFile) {
          await visaService.uploadVisaDocument(id, passportPhotoFile, 'VISA_PHOTO');
        }

        // If there's a selected appointment, book it now
        if (selectedSlotId && selectedDate && selectedTime && selectedEmbassy) {
          try {
            // Update application with embassy if not already set
            if (!formData.embassyId || formData.embassyId !== selectedEmbassy) {
              await visaService.updateVisaApplication(id, {
                embassyId: selectedEmbassy,
              });
            }

            // Book the appointment
            await appointmentService.bookAppointment({
              appointmentSlotId: selectedSlotId,
              visaApplicationId: id,
              scheduledDate: selectedDate,
              scheduledTime: selectedTime,
              embassyId: selectedEmbassy,
            });

            // Reload application to get updated appointment details
            const updatedAppData = await visaService.getVisaApplicationById(id);
            setApplication(updatedAppData.application);
            setFormData({ ...formData, embassyId: selectedEmbassy });

            // If biometrics are not needed (valid biometrics on file), also submit to embassy
            // Check both biometricsStatus and application.requiresAppointment to be safe
            if (!biometricsStatus?.needsCollection && !updatedAppData.application.requiresAppointment) {
              try {
                await visaService.submitToEmbassy(id, selectedEmbassy);
                // Reload again to get the updated status
                const submittedAppData = await visaService.getVisaApplicationById(id);
                setApplication(submittedAppData.application);
                setSuccess('Application updated, appointment booked, and submitted to embassy successfully!');
              } catch (submitErr: any) {
                // Appointment was booked but submission failed - still show success for appointment
                setSuccess('Application updated and appointment booked successfully! However, submission to embassy failed. Please try submitting again.');
                setError(submitErr.response?.data?.error || 'Failed to submit application to embassy');
              }
            } else {
              setSuccess('Application updated and appointment booked successfully!');
            }

            // Clear selected appointment
            setSelectedTime('');
            setSelectedSlotId('');
            setSelectedDate('');
            setSelectedEmbassy('');
          } catch (appointmentErr: any) {
            // Appointment booking failed - refresh available slots and show error
            setError(appointmentErr.response?.data?.error || 'Failed to book appointment. The selected slot may no longer be available.');
            
            // Refresh available slots for the selected date
            if (selectedDate && selectedEmbassy) {
              try {
                const selectedDateObj = new Date(selectedDate);
                const startOfMonth = new Date(selectedDateObj.getFullYear(), selectedDateObj.getMonth(), 1);
                const endOfMonth = new Date(selectedDateObj.getFullYear(), selectedDateObj.getMonth() + 1, 0);
                
                const slotsData = await appointmentService.getAvailableAppointments({
                  embassyId: selectedEmbassy,
                  startDate: startOfMonth.toISOString().split('T')[0],
                  endDate: endOfMonth.toISOString().split('T')[0],
                  includeAvailability: true,
                });
                
                const selectedDateStr = selectedDate;
                setAvailableSlots(slotsData.appointments.filter(slot => 
                  slot.scheduledDate.split('T')[0] === selectedDateStr
                ));
                
                if (slotsData.availabilityByDate) {
                  setAvailabilityByDate(slotsData.availabilityByDate);
                }
                if (slotsData.maxPerDay) {
                  setMaxAppointmentsPerDay(slotsData.maxPerDay);
                }
                
                // Clear selected slot since it's no longer available
                setSelectedSlotId('');
                setSelectedTime('');
                setShowAppointmentScheduling(true);
              } catch (refreshErr) {
                console.error('Failed to refresh available slots:', refreshErr);
              }
            }
            
            // Don't navigate away - let user select a new appointment
            setLoading(false);
            setUploadingDocuments(false);
            return;
          }
        }
        
        // Reload application to get updated documents after uploads
        if (applicationId) {
          const finalAppData = await visaService.getVisaApplicationById(applicationId);
          setApplication(finalAppData.application);
        }

        // Use uniqueId from application if available
        const uniqueIdToNavigate = seafarerUniqueId || application?.seafarer?.uniqueId;
        if (uniqueIdToNavigate) {
          navigate(`/agency/seafarer/${uniqueIdToNavigate}`);
        } else {
          // Fallback: navigate back
          navigate(-1);
        }
      } else if (seafarerId) {
        // Create new application
        const response = await visaService.createVisaApplication({
          seafarerId: seafarerId, // Database ID for the API
          ...formData,
        });
        // If application was created, reload it to get the full details
        if (response.application?.id) {
          const appData = await visaService.getVisaApplicationById(response.application.id);
          setApplication(appData.application);
          const applicationId = response.application.id;

          // Upload all required documents
          if (contractFile) {
            await visaService.uploadVisaDocument(applicationId, contractFile, 'CONTRACT');
          }
          if (guaranteeLetterFile) {
            await visaService.uploadVisaDocument(applicationId, guaranteeLetterFile, 'GUARANTEE_LETTER');
          }
          if (invitationLetterFile) {
            await visaService.uploadVisaDocument(applicationId, invitationLetterFile, 'INVITATION_LETTER');
          }
          if (passportPhotoFile) {
            await visaService.uploadVisaDocument(applicationId, passportPhotoFile, 'VISA_PHOTO');
          }
          
          // Reload application to get updated documents
          const updatedAppData = await visaService.getVisaApplicationById(applicationId);
          setApplication(updatedAppData.application);

          // If biometrics are valid and no appointment is needed, submit directly to embassy
          // Check if we need to auto-submit (valid biometrics, no appointment required)
          if (!biometricsStatus?.needsCollection && !updatedAppData.application.requiresAppointment && updatedAppData.application.biometricsCollected) {
            // Need embassy ID to submit - check if it's in formData or need to select one
            if (formData.embassyId) {
              try {
                await visaService.submitToEmbassy(applicationId, formData.embassyId);
                // Reload to get updated status
                const submittedAppData = await visaService.getVisaApplicationById(applicationId);
                setApplication(submittedAppData.application);
                setSuccess('Application created and submitted to embassy successfully!');
                // Navigate to edit/view mode
                navigate(`/agency/visa/${applicationId}?seafarerUniqueId=${seafarerUniqueIdParam || ''}`, { replace: true });
                setLoading(false);
                setUploadingDocuments(false);
                return;
              } catch (submitErr: any) {
                setError(submitErr.response?.data?.error || 'Failed to submit application to embassy. Please select an embassy and submit manually.');
                // Continue to allow user to select embassy and submit manually
              }
            } else {
              // No embassy selected yet - navigate to edit mode so user can select embassy and submit
              setSuccess('Application created successfully! Please select an embassy and submit to embassy.');
              navigate(`/agency/visa/${applicationId}?seafarerUniqueId=${seafarerUniqueIdParam || ''}`, { replace: true });
              setLoading(false);
              setUploadingDocuments(false);
              return;
            }
          }

          // If there's a selected appointment, book it now
          if (selectedSlotId && selectedDate && selectedTime && selectedEmbassy) {
            try {
              // Update application with embassy first
              await visaService.updateVisaApplication(applicationId, {
                embassyId: selectedEmbassy,
              });

              // Book the appointment
              await appointmentService.bookAppointment({
                appointmentSlotId: selectedSlotId,
                visaApplicationId: applicationId,
                scheduledDate: selectedDate,
                scheduledTime: selectedTime,
                embassyId: selectedEmbassy,
              });

              // Reload application to get updated appointment details
              const updatedAppData = await visaService.getVisaApplicationById(applicationId);
              setApplication(updatedAppData.application);
              setFormData({ ...formData, embassyId: selectedEmbassy });

              // If biometrics are not needed (valid biometrics on file), also submit to embassy
              // Check both biometricsStatus and application.requiresAppointment to be safe
              if (!biometricsStatus?.needsCollection && !updatedAppData.application.requiresAppointment) {
                try {
                  await visaService.submitToEmbassy(applicationId, selectedEmbassy);
                  // Reload again to get the updated status
                  const submittedAppData = await visaService.getVisaApplicationById(applicationId);
                  setApplication(submittedAppData.application);
                  setSuccess('Application created, appointment booked, and submitted to embassy successfully!');
                } catch (submitErr: any) {
                  // Appointment was booked but submission failed - still show success for appointment
                  setSuccess('Application created and appointment booked successfully! However, submission to embassy failed. Please try submitting again.');
                  setError(submitErr.response?.data?.error || 'Failed to submit application to embassy');
                }
              } else {
                setSuccess('Application created and appointment booked successfully!');
              }

              // Clear selected appointment
              setSelectedTime('');
              setSelectedSlotId('');
              setSelectedDate('');
              setSelectedEmbassy('');
            } catch (appointmentErr: any) {
              // Appointment booking failed - refresh available slots and show error
              setError(appointmentErr.response?.data?.error || 'Failed to book appointment. The selected slot may no longer be available.');
              
              // Refresh available slots for the selected date
              if (selectedDate && selectedEmbassy) {
                try {
                  const selectedDateObj = new Date(selectedDate);
                  const startOfMonth = new Date(selectedDateObj.getFullYear(), selectedDateObj.getMonth(), 1);
                  const endOfMonth = new Date(selectedDateObj.getFullYear(), selectedDateObj.getMonth() + 1, 0);
                  
                  const slotsData = await appointmentService.getAvailableAppointments({
                    embassyId: selectedEmbassy,
                    startDate: startOfMonth.toISOString().split('T')[0],
                    endDate: endOfMonth.toISOString().split('T')[0],
                    includeAvailability: true,
                  });
                  
                  const selectedDateStr = selectedDate;
                  setAvailableSlots(slotsData.appointments.filter(slot => 
                    slot.scheduledDate.split('T')[0] === selectedDateStr
                  ));
                  
                  if (slotsData.availabilityByDate) {
                    setAvailabilityByDate(slotsData.availabilityByDate);
                  }
                  if (slotsData.maxPerDay) {
                    setMaxAppointmentsPerDay(slotsData.maxPerDay);
                  }
                  
                  // Clear selected slot since it's no longer available
                  setSelectedSlotId('');
                  setSelectedTime('');
                  setShowAppointmentScheduling(true);
                } catch (refreshErr) {
                  console.error('Failed to refresh available slots:', refreshErr);
                }
              }
              
              // Don't navigate away - let user select a new appointment
              setLoading(false);
              return;
            }
          }

          // Switch to edit mode by updating the URL
          navigate(`/agency/visa/${applicationId}?seafarerUniqueId=${seafarerUniqueIdParam || ''}`, { replace: true });
        } else {
          // Navigate back to seafarer overview using uniqueId if available, otherwise go back
          if (seafarerUniqueIdParam) {
            navigate(`/agency/seafarer/${seafarerUniqueIdParam}`);
          } else {
            navigate(-1);
          }
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.error || `Failed to ${isEditMode ? 'update' : 'create'} visa application`);
    } finally {
      setLoading(false);
      setUploadingDocuments(false);
    }
  };

  return (
    <AgencyLayout>
      <div className="max-w-3xl mx-auto">
        <Button onClick={() => navigate(-1)} variant="outline" className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Card>
          <CardHeader>
            <CardTitle>
              {isEditMode 
                ? (application && !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) 
                    ? 'Visa Application Details' 
                    : 'Edit Visa Application')
                : 'Apply for Visa'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingApplication || loadingTimeline ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              </div>
            ) : application && (!isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) || application.appointmentScheduled) ? (
              // View mode (submitted applications or applications with scheduled appointments) - show timeline and document checklist
              <div className="space-y-6">
                {/* Application Info */}
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-lg mb-2">{application.country} - {application.visaType}</h3>
                  <p className="text-sm text-gray-600">Reference: {application.referenceNumber || 'N/A'}</p>
                  <p className="text-sm text-gray-600">Status: <span className={`font-medium ${
                    application.status === 'COMPLIANCE' ? 'text-orange-600' :
                    application.status === 'REJECTED' ? 'text-red-600' :
                    application.status === 'APPROVED' ? 'text-green-600' :
                    'text-gray-600'
                  }`}>{application.status.replace(/_/g, ' ')}</span></p>
                  
                  {/* Compliance Notes */}
                  {application.status === 'COMPLIANCE' && application.notes && (
                    <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-semibold text-orange-900 mb-2">Compliance Required</h4>
                          <p className="text-sm text-orange-800 whitespace-pre-wrap">{application.notes}</p>
                          <p className="text-xs text-orange-700 mt-2">
                            Please address the issues mentioned above and resubmit the required documents.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* Rejection Reason */}
                  {application.status === 'REJECTED' && application.rejectionReason && (
                    <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-start gap-2">
                        <XCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-semibold text-red-900 mb-2">Rejection Reason</h4>
                          <p className="text-sm text-red-800 whitespace-pre-wrap">{application.rejectionReason}</p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {application.embassy && (
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm font-medium text-blue-900 mb-1">Embassy Information</p>
                      <p className="text-sm text-blue-800">{application.embassy.name}</p>
                      {application.embassy.email && (
                        <p className="text-sm text-blue-700">Email: {application.embassy.email}</p>
                      )}
                      {application.embassy.phone && (
                        <p className="text-sm text-blue-700">Phone: {application.embassy.phone}</p>
                      )}
                      {application.embassy.address && (
                        <p className="text-sm text-blue-700">Address: {application.embassy.address}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Submission Notice */}
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-yellow-900 mb-1">
                        Application Submitted to Embassy
                      </p>
                      <p className="text-sm text-yellow-800">
                        This application has been submitted to the embassy and can no longer be edited. 
                        If you need to cancel or make changes, please contact the embassy directly using the contact information provided above.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Timeline */}
                {timelineData && (
                  <Card>
                    <CardContent className="pt-6">
                      <VisaStatusTimeline
                        timeline={timelineData.timeline}
                        currentStatus={timelineData.currentStatus}
                        processingStatus={timelineData.processingStatus}
                        nextSteps={timelineData.nextSteps}
                      />
                    </CardContent>
                  </Card>
                )}

                {/* Scheduled Appointment Display (View Only) */}
                {application?.appointmentSlot && application.appointmentScheduled && (
                  <Card className="border-green-200 bg-green-50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-green-600" />
                        Scheduled Biometrics Appointment
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm text-gray-500">Date</p>
                            <p className="font-semibold text-gray-900">
                              {application.appointmentSlot.scheduledDate 
                                ? new Date(application.appointmentSlot.scheduledDate).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                  })
                                : 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Time</p>
                            <p className="font-semibold text-gray-900">
                              {application.appointmentSlot.scheduledTime || 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Status</p>
                            <p className="font-semibold text-gray-900">
                              {application.appointmentSlot.status || 'N/A'}
                            </p>
                          </div>
                          {application.embassy && (
                            <div>
                              <p className="text-sm text-gray-500">Embassy</p>
                              <p className="font-semibold text-gray-900">
                                {application.embassy.name}
                              </p>
                            </div>
                          )}
                        </div>
                        <div className="pt-3 border-t">
                          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <p className="text-sm text-yellow-800">
                              <strong>Note:</strong> This appointment cannot be changed because the application has been submitted to the embassy. 
                              Please contact the embassy directly if you need to reschedule or cancel the appointment.
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Document Checklist */}
                {documentsStatus && (
                  <Card>
                    <CardContent className="pt-6">
                      <RequiredDocumentsChecklist
                        documents={documentsStatus.documents}
                        isValid={documentsStatus.isValid}
                        missing={documentsStatus.missing}
                        unverified={documentsStatus.unverified}
                        showDetails={true}
                        seafarerUniqueId={seafarerUniqueId || application.seafarer?.uniqueId || undefined}
                        onNavigateToProfile={() => {
                          const uniqueId = seafarerUniqueId || application.seafarer?.uniqueId;
                          if (uniqueId) {
                            navigate(`/agency/seafarer/${uniqueId}#documents`);
                          }
                        }}
                      />
                    </CardContent>
                  </Card>
                )}

                {/* Biometrics Status Info */}
                {application && !application.requiresBiometrics && application.biometricsCollected && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg mb-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-green-900 mb-1">
                          Valid Biometrics Found
                        </p>
                        <p className="text-sm text-green-800">
                          The seafarer has valid biometrics on file. No face-to-face appointment is required. 
                          You can proceed with online submission directly to the embassy.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons Based on Status */}
                <div className="flex gap-3 flex-wrap">
                  {/* Show Schedule Appointment button only if biometrics are required and not collected */}
                  {application.status === 'DOCUMENTS_SUBMITTED' && application.requiresBiometrics && !application.biometricsCollected && (
                    <Button
                      onClick={() => navigate(`/agency/appointments?visaApplicationId=${application.id}`)}
                      className="bg-orange-600 hover:bg-orange-700"
                    >
                      <Calendar className="w-4 h-4 mr-2" />
                      Schedule Appointment
                    </Button>
                  )}
                  {/* Show Submit button if biometrics are collected OR if biometrics are not required (valid biometrics on file) */}
                  {/* Also show for DRAFT status when biometrics are valid (no appointment needed) */}
                  {(application.status === 'BIOMETRICS_COLLECTED' || 
                    (application.status === 'DOCUMENTS_SUBMITTED' && !application.requiresBiometrics && application.biometricsCollected) ||
                    (application.status === 'DRAFT' && !application.requiresBiometrics && application.biometricsCollected)) && (
                    <Button
                      onClick={async () => {
                        if (!application.embassyId) {
                          setError('Please select an embassy first');
                          return;
                        }
                        try {
                          setLoading(true);
                          setError(null);
                          const submitResponse = await visaService.submitToEmbassy(application.id, application.embassyId);
                          // Use the application from the submit response (it has the updated status)
                          setApplication(submitResponse.application);
                          // Reload timeline and documents to get the latest data
                          const [timelineResponse, docsResponse] = await Promise.all([
                            visaService.getVisaApplicationTimeline(application.id),
                            visaService.getRequiredDocumentsStatus(application.id),
                          ]);
                          setTimelineData(timelineResponse);
                          setDocumentsStatus(docsResponse);
                          setSuccess('Application submitted to embassy successfully! The status has been updated to SUBMITTED_TO_EMBASSY.');
                          setTimeout(() => setSuccess(null), 5000);
                        } catch (err: any) {
                          setError(err.response?.data?.error || 'Failed to submit application');
                        } finally {
                          setLoading(false);
                        }
                      }}
                      className="bg-blue-600 hover:bg-blue-700"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Submit to Embassy
                        </>
                      )}
                    </Button>
                  )}

                  {/* Pickup Workflow Buttons */}
                  {application.status === 'READY_FOR_PICKUP' && (
                    <Button
                      onClick={async () => {
                        try {
                          setLoading(true);
                          setError(null);
                          const response = await visaService.updatePickupStatus(application.id, 'PICKUP_IN_PROGRESS');
                          setApplication(response.application);
                          const [timelineResponse, docsResponse] = await Promise.all([
                            visaService.getVisaApplicationTimeline(application.id),
                            visaService.getRequiredDocumentsStatus(application.id),
                          ]);
                          setTimelineData(timelineResponse);
                          setDocumentsStatus(docsResponse);
                          setSuccess('Status updated: Pickup in progress');
                          setTimeout(() => setSuccess(null), 3000);
                        } catch (err: any) {
                          setError(err.response?.data?.error || 'Failed to update status');
                        } finally {
                          setLoading(false);
                        }
                      }}
                      className="bg-purple-600 hover:bg-purple-700"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <MapPin className="w-4 h-4 mr-2" />
                          Mark as Going to Embassy
                        </>
                      )}
                    </Button>
                  )}

                  {application.status === 'PICKUP_IN_PROGRESS' && (
                    <Button
                      onClick={async () => {
                        try {
                          setLoading(true);
                          setError(null);
                          const response = await visaService.updatePickupStatus(application.id, 'PICKED_UP');
                          setApplication(response.application);
                          const [timelineResponse, docsResponse] = await Promise.all([
                            visaService.getVisaApplicationTimeline(application.id),
                            visaService.getRequiredDocumentsStatus(application.id),
                          ]);
                          setTimelineData(timelineResponse);
                          setDocumentsStatus(docsResponse);
                          setSuccess('Status updated: Visa picked up from embassy');
                          setTimeout(() => setSuccess(null), 3000);
                        } catch (err: any) {
                          setError(err.response?.data?.error || 'Failed to update status');
                        } finally {
                          setLoading(false);
                        }
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Mark as Picked Up
                        </>
                      )}
                    </Button>
                  )}

                  {application.status === 'PICKED_UP' && (
                    <Button
                      onClick={async () => {
                        try {
                          setLoading(true);
                          setError(null);
                          const response = await visaService.updatePickupStatus(application.id, 'AT_MANNING_AGENCY');
                          setApplication(response.application);
                          const [timelineResponse, docsResponse] = await Promise.all([
                            visaService.getVisaApplicationTimeline(application.id),
                            visaService.getRequiredDocumentsStatus(application.id),
                          ]);
                          setTimelineData(timelineResponse);
                          setDocumentsStatus(docsResponse);
                          setSuccess('Status updated: Visa received at manning agency');
                          setTimeout(() => setSuccess(null), 3000);
                        } catch (err: any) {
                          setError(err.response?.data?.error || 'Failed to update status');
                        } finally {
                          setLoading(false);
                        }
                      }}
                      className="bg-green-600 hover:bg-green-700"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <Building2 className="w-4 h-4 mr-2" />
                          Mark as Received at Agency
                        </>
                      )}
                    </Button>
                  )}

                  {application.status === 'AT_MANNING_AGENCY' && 
                   application.seafarer?.employmentStatus !== 'EMPLOYED' &&
                   application.seafarer?.currentEmployerId !== user?.id && (
                    <Button
                      onClick={async () => {
                        try {
                          setLoading(true);
                          setError(null);
                          const response = await employmentService.hireSeafarerFromVisaApplication(application.id);
                          setSuccess(`Seafarer hired successfully! Employment status updated.`);
                          setTimeout(() => setSuccess(null), 5000);
                          // Refresh application data
                          if (id) {
                            try {
                              const appData = await visaService.getVisaApplicationById(id);
                              setApplication(appData.application);
                            } catch (refreshErr) {
                              // If refresh fails, don't show error since hire was successful
                              console.error('Failed to refresh application data:', refreshErr);
                            }
                          }
                        } catch (err: any) {
                          setError(err.response?.data?.error || 'Failed to hire seafarer');
                        } finally {
                          setLoading(false);
                        }
                      }}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Hiring...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Hire Seafarer
                        </>
                      )}
                    </Button>
                  )}
                  {application.status === 'AT_MANNING_AGENCY' && 
                   application.seafarer?.employmentStatus === 'EMPLOYED' &&
                   application.seafarer?.currentEmployerId === user?.id && (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center gap-2 text-green-700">
                        <CheckCircle className="w-5 h-5" />
                        <span className="font-medium">Seafarer is already employed by your agency</span>
                      </div>
                    </div>
                  )}
                </div>
                {error && <div className="text-red-600 text-sm">{error}</div>}
              </div>
            ) : (
              // Edit mode - show form (only for editable statuses)
              <div>
                {/* Warning if trying to edit a non-draft application */}
                {application && application.status !== 'DRAFT' && (
                  <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <strong>Note:</strong> Once you submit this application to the embassy, it cannot be edited. 
                      To cancel a submitted application, you will need to contact the embassy directly.
                    </p>
                  </div>
                )}
            {/* 1. ALERT if has alert */}
            {/* Biometrics Status Alert */}
            {!loadingBiometrics && biometricsStatus && (
              <div className={`mb-6 p-4 rounded-lg border ${
                biometricsStatus.needsCollection 
                  ? 'bg-yellow-50 border-yellow-200' 
                  : 'bg-green-50 border-green-200'
              }`}>
                <div className="flex items-start gap-3">
                  {biometricsStatus.needsCollection ? (
                    <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                  ) : (
                    <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${
                      biometricsStatus.needsCollection ? 'text-yellow-800' : 'text-green-800'
                    }`}>
                      Biometrics Status: {biometricsStatus.status.replace('_', ' ')}
                    </p>
                    <p className={`text-sm mt-1 ${
                      biometricsStatus.needsCollection ? 'text-yellow-700' : 'text-green-700'
                    }`}>
                      {biometricsStatus.needsCollection 
                        ? 'Biometrics are expired or missing. You need to schedule a face-to-face appointment at an embassy to collect biometrics before submitting the visa application.'
                        : `Biometrics are valid until ${biometricsStatus.expiresAt ? new Date(biometricsStatus.expiresAt).toLocaleDateString() : 'N/A'}.`
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 2. Country and Visa Type and Purpose - Form Fields */}
            <form onSubmit={handleSubmit} className="space-y-4 mb-6">
              {/* Disable form fields if application is submitted */}
              {application && !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) ? (
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <p className="text-sm text-gray-600 text-center">
                    This application has been submitted and cannot be edited.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">Country</label>
                    <select
                      value={formData.country}
                      disabled={application ? !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) : false}
                      className="w-full p-2 border rounded disabled:bg-gray-100 disabled:cursor-not-allowed"
                      onChange={async (e) => {
                        setFormData({ ...formData, country: e.target.value, embassyId: '' });
                        // Reset embassy when country changes and reload embassies if visa type is set
                        setAvailableEmbassies([]);
                        // Load embassies in edit mode OR when creating new application with valid biometrics
                        if (e.target.value && formData.visaType && (isEditMode || !biometricsStatus?.needsCollection)) {
                          try {
                            setLoadingEmbassies(true);
                            const embassiesData = await visaService.getAvailableEmbassies(
                              e.target.value,
                              formData.visaType
                            );
                            setAvailableEmbassies(embassiesData.embassies);
                          } catch (err) {
                            console.error('Failed to load embassies:', err);
                          } finally {
                            setLoadingEmbassies(false);
                          }
                        }
                      }}
                      required
                    >
                      <option value="">Select a country...</option>
                      <option value="China">China</option>
                      <option value="United States">United States</option>
                      <option value="United Kingdom">United Kingdom</option>
                      <option value="Canada">Canada</option>
                      <option value="Australia">Australia</option>
                      <option value="Germany">Germany</option>
                      <option value="France">France</option>
                      <option value="Italy">Italy</option>
                      <option value="Spain">Spain</option>
                      <option value="Netherlands">Netherlands</option>
                      <option value="Belgium">Belgium</option>
                      <option value="Switzerland">Switzerland</option>
                      <option value="Japan">Japan</option>
                      <option value="South Korea">South Korea</option>
                      <option value="Singapore">Singapore</option>
                      <option value="Malaysia">Malaysia</option>
                      <option value="Thailand">Thailand</option>
                      <option value="Philippines">Philippines</option>
                      <option value="Indonesia">Indonesia</option>
                      <option value="India">India</option>
                      <option value="United Arab Emirates">United Arab Emirates</option>
                      <option value="Saudi Arabia">Saudi Arabia</option>
                      <option value="Qatar">Qatar</option>
                      <option value="Kuwait">Kuwait</option>
                      <option value="Bahrain">Bahrain</option>
                      <option value="Oman">Oman</option>
                      <option value="Egypt">Egypt</option>
                      <option value="South Africa">South Africa</option>
                      <option value="Brazil">Brazil</option>
                      <option value="Argentina">Argentina</option>
                      <option value="Chile">Chile</option>
                      <option value="Mexico">Mexico</option>
                      <option value="Panama">Panama</option>
                      <option value="Norway">Norway</option>
                      <option value="Denmark">Denmark</option>
                      <option value="Sweden">Sweden</option>
                      <option value="Finland">Finland</option>
                      <option value="Poland">Poland</option>
                      <option value="Russia">Russia</option>
                      <option value="Turkey">Turkey</option>
                      <option value="Greece">Greece</option>
                      <option value="Portugal">Portugal</option>
                      <option value="New Zealand">New Zealand</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Visa Type</label>
                    <select
                      value={formData.visaType}
                      onChange={async (e) => {
                        setFormData({ ...formData, visaType: e.target.value as any, embassyId: '' });
                        // Reset embassy when visa type changes and reload embassies
                        setAvailableEmbassies([]);
                        // Load embassies in edit mode OR when creating new application with valid biometrics
                        if (formData.country && e.target.value && (isEditMode || !biometricsStatus?.needsCollection)) {
                          try {
                            setLoadingEmbassies(true);
                            const embassiesData = await visaService.getAvailableEmbassies(
                              formData.country,
                              e.target.value as any
                            );
                            setAvailableEmbassies(embassiesData.embassies);
                          } catch (err) {
                            console.error('Failed to load embassies:', err);
                          } finally {
                            setLoadingEmbassies(false);
                          }
                        }
                      }}
                      className="w-full p-2 border rounded disabled:bg-gray-100 disabled:cursor-not-allowed"
                      required
                      disabled={!formData.country || (application ? !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) : false)}
                    >
                      <option value="TOURIST">Tourist</option>
                      <option value="BUSINESS">Business</option>
                      <option value="WORK">Work</option>
                      <option value="TRANSIT">Transit</option>
                      <option value="CREW">Crew</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  {/* Embassy Selection */}
                  {/* Show embassy selection in edit mode OR when creating new application with valid biometrics */}
                  {((isEditMode && formData.country && formData.visaType) || 
                    (!isEditMode && formData.country && formData.visaType && !biometricsStatus?.needsCollection)) && (
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Select Embassy 
                        {/* Show required indicator when biometrics are valid */}
                        {(!biometricsStatus?.needsCollection || (application && !application.requiresBiometrics && application.biometricsCollected)) && (
                          <span className="text-red-500">*</span>
                        )}
                        {application?.embassy?.name && <span className="text-gray-500 font-normal">(Current: {application.embassy.name})</span>}
                      </label>
                      {loadingEmbassies ? (
                        <div className="flex items-center gap-2 py-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span className="text-sm text-gray-600">Loading embassies...</span>
                        </div>
                      ) : availableEmbassies.length === 0 && formData.country && formData.visaType ? (
                        <p className="text-sm text-gray-600 py-2">No embassies available for this country and visa type.</p>
                      ) : (
                        <select
                          value={formData.embassyId}
                          onChange={async (e) => {
                            const embassyId = e.target.value;
                            setFormData({ ...formData, embassyId });
                            // Also update the application if in edit mode
                            if (isEditMode && id && embassyId) {
                              try {
                                await visaService.updateVisaApplication(id, { embassyId });
                                // Reload application to get updated embassy info
                                const data = await visaService.getVisaApplicationById(id);
                                setApplication(data.application);
                                setSuccess('Embassy updated successfully!');
                                setTimeout(() => setSuccess(null), 3000);
                              } catch (err: any) {
                                setError(err.response?.data?.error || 'Failed to update embassy');
                              }
                            }
                            // For new applications, load available embassies if not already loaded
                            if (!isEditMode && embassyId && formData.country && formData.visaType && availableEmbassies.length === 0) {
                              try {
                                setLoadingEmbassies(true);
                                const embassiesData = await visaService.getAvailableEmbassies(
                                  formData.country,
                                  formData.visaType
                                );
                                setAvailableEmbassies(embassiesData.embassies);
                              } catch (err) {
                                console.error('Failed to load embassies:', err);
                              } finally {
                                setLoadingEmbassies(false);
                              }
                            }
                          }}
                          className="w-full p-2 border rounded"
                          required={!biometricsStatus?.needsCollection || (application && !application.requiresBiometrics && application.biometricsCollected)}
                        >
                          <option value="">Select an embassy...</option>
                          {availableEmbassies.map((embassy) => (
                            <option key={embassy.id} value={embassy.id}>
                              {embassy.name} - {embassy.country}
                            </option>
                          ))}
                        </select>
                      )}
                      {/* Show helper text when embassy is required due to valid biometrics */}
                      {(!biometricsStatus?.needsCollection || (application && !application.requiresBiometrics && application.biometricsCollected)) && (
                        <p className="text-xs text-gray-500 mt-1">
                          Embassy selection is required when biometrics are valid and no appointment is needed.
                        </p>
                      )}
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium mb-1">Purpose (Optional)</label>
                    <Input
                      value={formData.purpose}
                      disabled={application ? !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) : false}
                      onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                      className="disabled:bg-gray-100 disabled:cursor-not-allowed"
                    />
                  </div>

                  {/* Required Documents Upload Section */}
                  <div className="mt-6 space-y-4">
                    <h3 className="text-lg font-semibold">Required Documents</h3>
                    <p className="text-sm text-gray-600 mb-4">Please upload the following required documents:</p>
                    
                    {/* Contract (PDF) */}
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Contract (PDF) <span className="text-red-500">*</span>
                      </label>
                      {uploadedDocuments.contract ? (
                        <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span className="text-sm text-green-700">{uploadedDocuments.contract.fileName}</span>
                          {application && isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setUploadedDocuments({ ...uploadedDocuments, contract: undefined });
                                setContractFile(null);
                              }}
                              className="ml-auto text-xs"
                            >
                              Change
                            </Button>
                          )}
                        </div>
                      ) : (
                        <div>
                          <Input
                            type="file"
                            accept=".pdf,application/pdf"
                            disabled={application ? !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) : false}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                if (file.type !== 'application/pdf') {
                                  setError('Contract must be a PDF file');
                                  return;
                                }
                                setContractFile(file);
                              }
                            }}
                            className="disabled:bg-gray-100 disabled:cursor-not-allowed"
                            required={!uploadedDocuments.contract}
                          />
                          <p className="text-xs text-gray-500 mt-1">PDF format only</p>
                        </div>
                      )}
                    </div>

                    {/* Guarantee Letter (PDF) */}
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Guarantee Letter (PDF) <span className="text-red-500">*</span>
                      </label>
                      {uploadedDocuments.guaranteeLetter ? (
                        <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span className="text-sm text-green-700">{uploadedDocuments.guaranteeLetter.fileName}</span>
                          {application && isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setUploadedDocuments({ ...uploadedDocuments, guaranteeLetter: undefined });
                                setGuaranteeLetterFile(null);
                              }}
                              className="ml-auto text-xs"
                            >
                              Change
                            </Button>
                          )}
                        </div>
                      ) : (
                        <div>
                          <Input
                            type="file"
                            accept=".pdf,application/pdf"
                            disabled={application ? !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) : false}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                if (file.type !== 'application/pdf') {
                                  setError('Guarantee Letter must be a PDF file');
                                  return;
                                }
                                setGuaranteeLetterFile(file);
                              }
                            }}
                            className="disabled:bg-gray-100 disabled:cursor-not-allowed"
                            required={!uploadedDocuments.guaranteeLetter}
                          />
                          <p className="text-xs text-gray-500 mt-1">PDF format only</p>
                        </div>
                      )}
                    </div>

                    {/* Invitation Letter (PDF) */}
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Invitation Letter (PDF) <span className="text-red-500">*</span>
                      </label>
                      {uploadedDocuments.invitationLetter ? (
                        <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span className="text-sm text-green-700">{uploadedDocuments.invitationLetter.fileName}</span>
                          {application && isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setUploadedDocuments({ ...uploadedDocuments, invitationLetter: undefined });
                                setInvitationLetterFile(null);
                              }}
                              className="ml-auto text-xs"
                            >
                              Change
                            </Button>
                          )}
                        </div>
                      ) : (
                        <div>
                          <Input
                            type="file"
                            accept=".pdf,application/pdf"
                            disabled={application ? !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) : false}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                if (file.type !== 'application/pdf') {
                                  setError('Invitation Letter must be a PDF file');
                                  return;
                                }
                                setInvitationLetterFile(file);
                              }
                            }}
                            className="disabled:bg-gray-100 disabled:cursor-not-allowed"
                            required={!uploadedDocuments.invitationLetter}
                          />
                          <p className="text-xs text-gray-500 mt-1">PDF format only</p>
                        </div>
                      )}
                    </div>

                    {/* Passport Photo (Image) */}
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Passport-Size Picture (Image) <span className="text-red-500">*</span>
                      </label>
                      {uploadedDocuments.passportPhoto ? (
                        <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span className="text-sm text-green-700">{uploadedDocuments.passportPhoto.fileName}</span>
                          {application && isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setUploadedDocuments({ ...uploadedDocuments, passportPhoto: undefined });
                                setPassportPhotoFile(null);
                              }}
                              className="ml-auto text-xs"
                            >
                              Change
                            </Button>
                          )}
                        </div>
                      ) : (
                        <div>
                          <Input
                            type="file"
                            accept="image/jpeg,image/jpg,image/png,image/webp"
                            disabled={application ? !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) : false}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                if (!file.type.startsWith('image/')) {
                                  setError('Passport Photo must be an image file');
                                  return;
                                }
                                setPassportPhotoFile(file);
                              }
                            }}
                            className="disabled:bg-gray-100 disabled:cursor-not-allowed"
                            required={!uploadedDocuments.passportPhoto}
                          />
                          <p className="text-xs text-gray-500 mt-1">JPEG, PNG, or WebP format only</p>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </form>

                      {/* 3. If has biometrics schedule */}
                      {/* Biometrics Schedule Section - requires country and visa type */}
                      {/* Only show if biometrics are needed AND application requires appointment */}
                      {biometricsStatus?.needsCollection && 
                       (application?.requiresAppointment !== false) && 
                       formData.country && 
                       formData.visaType && 
                       isApplicationEditable(application?.status, application?.appointmentScheduled, application?.submittedAt) && (
                        <Card id="biometrics-schedule-section" className="mb-6 border-orange-200 bg-orange-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-orange-600" />
                    Schedule Biometrics Appointment
                  </CardTitle>
                  <CardDescription>
                    Select an embassy and available appointment slot for face-to-face biometrics collection. You must have Country and Visa Type selected above.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Load embassies when country and visa type are available */}
                  {!availableEmbassies.length && formData.country && formData.visaType && !loadingEmbassies && (
                    <Button
                      onClick={async () => {
                        try {
                          setLoadingEmbassies(true);
                          const embassiesData = await visaService.getAvailableEmbassies(
                            formData.country,
                            formData.visaType
                          );
                          setAvailableEmbassies(embassiesData.embassies);
                          if (embassiesData.embassies.length > 0) {
                            setShowAppointmentScheduling(true);
                          }
                        } catch (err: any) {
                          setError(err.response?.data?.error || 'Failed to load embassies');
                        } finally {
                          setLoadingEmbassies(false);
                        }
                      }}
                      variant="outline"
                      className="w-full"
                    >
                      <Calendar className="w-4 h-4 mr-2" />
                      Load Available Embassies
                    </Button>
                  )}

                  {/* Embassy Selection */}
                  {showAppointmentScheduling && (
                    <>
                      <div>
                        <label className="block text-sm font-medium mb-2">Select Embassy</label>
                        {loadingEmbassies ? (
                          <div className="flex items-center gap-2 py-2">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span className="text-sm text-gray-600">Loading embassies...</span>
                          </div>
                        ) : availableEmbassies.length === 0 ? (
                          <p className="text-sm text-gray-600 py-2">No embassies available for this country and visa type.</p>
                        ) : (
                          <select
                            value={selectedEmbassy}
                            onChange={async (e) => {
                              setSelectedEmbassy(e.target.value);
                              setSelectedTime('');
                              setSelectedSlotId('');
                              if (e.target.value && selectedDate) {
                                setLoadingSlots(true);
                                try {
                                  const slots = await appointmentService.getAvailableAppointments({
                                    embassyId: e.target.value,
                                    startDate: selectedDate,
                                    endDate: selectedDate,
                                  });
                                  setAvailableSlots(slots.appointments);
                                } catch (err) {
                                  console.error('Failed to load slots:', err);
                                  setAvailableSlots([]);
                                } finally {
                                  setLoadingSlots(false);
                                }
                              }
                            }}
                            className="w-full p-2 border rounded"
                          >
                            <option value="">Select an embassy...</option>
                            {availableEmbassies.map((embassy) => (
                              <option key={embassy.id} value={embassy.id}>
                                {embassy.name} - {embassy.country}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      {/* Date Selection with Calendar View */}
                      {selectedEmbassy && (
                        <div>
                          <label className="block text-sm font-medium mb-2">Select Date</label>
                          <Input
                            type="date"
                            value={selectedDate}
                            min={new Date().toISOString().split('T')[0]}
                            onChange={async (e) => {
                              setSelectedDate(e.target.value);
                              setSelectedTime('');
                              setSelectedSlotId('');
                              if (e.target.value && selectedEmbassy) {
                                setLoadingSlots(true);
                                try {
                                  // Get availability for the month (start and end of month)
                                  const selectedDateObj = new Date(e.target.value);
                                  const startOfMonth = new Date(selectedDateObj.getFullYear(), selectedDateObj.getMonth(), 1);
                                  const endOfMonth = new Date(selectedDateObj.getFullYear(), selectedDateObj.getMonth() + 1, 0);
                                  
                                  const slotsData = await appointmentService.getAvailableAppointments({
                                    embassyId: selectedEmbassy,
                                    startDate: startOfMonth.toISOString().split('T')[0],
                                    endDate: endOfMonth.toISOString().split('T')[0],
                                    includeAvailability: true,
                                  });
                                  
                                  // Filter to selected date only
                                  const selectedDateStr = e.target.value;
                                  setAvailableSlots(slotsData.appointments.filter(slot => 
                                    slot.scheduledDate.split('T')[0] === selectedDateStr
                                  ));
                                  
                                  // Store availability info
                                  if (slotsData.availabilityByDate) {
                                    setAvailabilityByDate(slotsData.availabilityByDate);
                                  }
                                  if (slotsData.maxPerDay) {
                                    setMaxAppointmentsPerDay(slotsData.maxPerDay);
                                  }
                                } catch (err) {
                                  console.error('Failed to load slots:', err);
                                  setAvailableSlots([]);
                                } finally {
                                  setLoadingSlots(false);
                                }
                              }
                            }}
                            className="mb-2"
                          />
                          {selectedDate && availabilityByDate[selectedDate] && (
                            <div className={`text-sm p-2 rounded ${
                              availabilityByDate[selectedDate].isFull 
                                ? 'bg-red-50 text-red-700 border border-red-200' 
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}>
                              {availabilityByDate[selectedDate].isFull ? (
                                <span className="font-medium">Full ({availabilityByDate[selectedDate].booked}/{maxAppointmentsPerDay} booked)</span>
                              ) : (
                                <span>
                                  {availabilityByDate[selectedDate].available} available slot(s) 
                                  ({availabilityByDate[selectedDate].booked}/{maxAppointmentsPerDay} booked)
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Available Slots */}
                      {selectedEmbassy && selectedDate && (
                        <div>
                          <label className="block text-sm font-medium mb-2">Available Time Slots</label>
                          {loadingSlots ? (
                            <div className="flex items-center gap-2 py-4">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span className="text-sm text-gray-600">Loading available slots...</span>
                            </div>
                          ) : selectedDate && availabilityByDate[selectedDate]?.isFull ? (
                            <div className="py-4">
                              <p className="text-sm text-red-600 font-medium mb-2">
                                This date is full ({availabilityByDate[selectedDate].booked}/{maxAppointmentsPerDay} appointments booked). Please select another date.
                              </p>
                            </div>
                          ) : availableSlots.length === 0 ? (
                            <div className="py-4">
                              <p className="text-sm text-gray-600 mb-2">
                                {selectedDate && availabilityByDate[selectedDate] 
                                  ? availabilityByDate[selectedDate].available === 0 && !availabilityByDate[selectedDate].isFull
                                    ? `All slots for this date are booked (${availabilityByDate[selectedDate].booked}/${maxAppointmentsPerDay}). Please select another date.`
                                    : `No available slots for this date. Please select another date.`
                                  : 'No appointment slots have been created for this date yet. The embassy may create slots for this date later. Please select another date or contact the embassy.'}
                              </p>
                            </div>
                          ) : (
                            <>
                              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                                {availableSlots.map((slot) => (
                                  <Button
                                    key={slot.id}
                                    variant={selectedSlotId === slot.id ? "default" : "outline"}
                                    onClick={() => {
                                      setSelectedTime(slot.scheduledTime);
                                      setSelectedSlotId(slot.id);
                                    }}
                                    size="sm"
                                    className={`h-10 px-3 flex items-center justify-center gap-1.5 ${
                                      selectedSlotId === slot.id ? 'bg-blue-600 text-white hover:bg-blue-700' : ''
                                    }`}
                                  >
                                    <Clock className="w-3 h-3" />
                                    <span className="text-xs font-medium">{slot.scheduledTime}</span>
                                  </Button>
                                ))}
                              </div>
                              
                              {/* Selected Appointment Preview */}
                              {selectedDate && selectedTime && selectedEmbassy && (
                                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                  <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                      <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                                        <Calendar className="w-4 h-4" />
                                        Selected Appointment
                                      </h4>
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                        <div>
                                          <p className="text-blue-700 font-medium">Date:</p>
                                          <p className="text-blue-900">
                                            {new Date(selectedDate).toLocaleDateString('en-US', {
                                              year: 'numeric',
                                              month: 'long',
                                              day: 'numeric',
                                              weekday: 'long',
                                            })}
                                          </p>
                                        </div>
                                        <div>
                                          <p className="text-blue-700 font-medium">Time:</p>
                                          <p className="text-blue-900 text-lg font-semibold">{selectedTime}</p>
                                        </div>
                                        <div className="md:col-span-2">
                                          <p className="text-blue-700 font-medium">Embassy:</p>
                                          <p className="text-blue-900">
                                            {availableEmbassies.find(e => e.id === selectedEmbassy)?.name || 'N/A'}
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  {isEditMode && id && (
                                    <Button
                                      onClick={async () => {
                                        if (!selectedEmbassy || !selectedDate || !selectedTime || !selectedSlotId) return;
                                        setBookingAppointment(true);
                                        try {
                                          // For edit mode: update existing application and book appointment
                                          await visaService.updateVisaApplication(id, {
                                            embassyId: selectedEmbassy,
                                          });
                                          await appointmentService.bookAppointment({
                                            appointmentSlotId: selectedSlotId,
                                            visaApplicationId: id,
                                            scheduledDate: selectedDate,
                                            scheduledTime: selectedTime,
                                            embassyId: selectedEmbassy,
                                          });
                                          setSuccess('Appointment scheduled successfully and embassy assigned!');
                                          // Reload application data to get appointment details
                                          const data = await visaService.getVisaApplicationById(id);
                                          setApplication(data.application);
                                          setFormData({ ...formData, embassyId: selectedEmbassy });
                                          // Reload timeline and documents
                                          const [timelineResponse, docsResponse] = await Promise.all([
                                            visaService.getVisaApplicationTimeline(id),
                                            visaService.getRequiredDocumentsStatus(id),
                                          ]);
                                          setTimelineData(timelineResponse);
                                          setDocumentsStatus(docsResponse);
                                          // Reset selection
                                          setSelectedTime('');
                                          setSelectedSlotId('');
                                          setShowAppointmentScheduling(false);
                                          setTimeout(() => {
                                            setSuccess(null);
                                          }, 5000);
                                        } catch (err: any) {
                                          setError(err.response?.data?.error || 'Failed to book appointment');
                                        } finally {
                                          setBookingAppointment(false);
                                        }
                                      }}
                                      disabled={bookingAppointment || !selectedSlotId}
                                      className="mt-3 w-full bg-blue-600 hover:bg-blue-700 text-white"
                                    >
                                      {bookingAppointment ? (
                                        <>
                                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                          Booking...
                                        </>
                                      ) : (
                                        <>
                                          <Calendar className="w-4 h-4 mr-2" />
                                          Confirm & Book Appointment
                                        </>
                                      )}
                                    </Button>
                                  )}
                                  {!isEditMode && (
                                    <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                                      <p>Please complete and submit the visa application form first. After submitting, you can book this appointment.</p>
                                    </div>
                                  )}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Show message if country or visa type is not selected */}
            {/* Only show if biometrics are needed AND application requires appointment */}
            {biometricsStatus?.needsCollection && 
             (application?.requiresAppointment !== false) && 
             (!formData.country || !formData.visaType) && (
              <Card className="mb-6 border-gray-200 bg-gray-50">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <AlertCircle className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    <p>Please select <strong>Country</strong> and <strong>Visa Type</strong> above to schedule a biometrics appointment.</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 4. Required Documents Section */}
            {/* Required Documents Check - Show for both create and edit modes */}
            {(isEditMode && id) || (!isEditMode && seafarerId) ? (
              <Card className="mb-6">
                <CardContent className="pt-6">
                  {loadingTimeline ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                    </div>
                  ) : documentsStatus ? (
                    <RequiredDocumentsChecklist
                      documents={documentsStatus.documents}
                      isValid={documentsStatus.isValid}
                      missing={documentsStatus.missing}
                      unverified={documentsStatus.unverified}
                      showDetails={true}
                      seafarerUniqueId={seafarerUniqueId || seafarerUniqueIdParam || application?.seafarer?.uniqueId || undefined}
                      onNavigateToProfile={() => {
                        const uniqueId = seafarerUniqueId || seafarerUniqueIdParam || application?.seafarer?.uniqueId;
                        if (uniqueId) {
                          navigate(`/agency/seafarer/${uniqueId}#documents`);
                        }
                      }}
                    />
                  ) : null}
                </CardContent>
              </Card>
            ) : null}

            {/* 5. Button Submit */}
            {success && (
              <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
                {success}
              </div>
            )}
            {error && <div className="mb-4 text-red-600 text-sm">{error}</div>}
            <Button 
              onClick={() => {
                const fakeEvent = {
                  preventDefault: () => {},
                } as React.FormEvent;
                handleSubmit(fakeEvent);
              }}
              disabled={loading || loadingApplication || uploadingDocuments || (application ? !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) : false)} 
              className="w-full"
            >
              {(loading || uploadingDocuments) ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {uploadingDocuments 
                ? 'Uploading Documents...'
                : isEditMode 
                  ? (application && !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt)
                      ? 'Application Submitted'
                      : 'Update Application')
                  : 'Submit Application'}
            </Button>

            {/* Scheduled Appointment Display (Show in editable mode if appointment is scheduled) */}
            {application?.appointmentSlot && application.appointmentScheduled && isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) && (
              <Card className="mb-6 border-green-200 bg-green-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-green-600" />
                    Scheduled Biometrics Appointment
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-500">Date</p>
                        <p className="font-semibold text-gray-900">
                          {application.appointmentSlot.scheduledDate 
                            ? new Date(application.appointmentSlot.scheduledDate).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                              })
                            : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Time</p>
                        <p className="font-semibold text-gray-900">
                          {application.appointmentSlot.scheduledTime || 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Status</p>
                        <p className="font-semibold text-gray-900">
                          {application.appointmentSlot.status || 'N/A'}
                        </p>
                      </div>
                      {application.embassy && (
                        <div>
                          <p className="text-sm text-gray-500">Embassy</p>
                          <p className="font-semibold text-gray-900">
                            {application.embassy.name}
                          </p>
                        </div>
                      )}
                    </div>
                    {/* Show Edit button only if appointment is not yet scheduled and application is editable */}
                    {isEditMode && id && isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) && !application.appointmentScheduled ? (
                      <div className="pt-3 border-t">
                        <Button
                          onClick={async () => {
                            // Load embassies and open scheduling section
                            if (application.country && application.visaType) {
                              try {
                                setLoadingEmbassies(true);
                                const embassiesData = await visaService.getAvailableEmbassies(
                                  application.country,
                                  application.visaType
                                );
                                setAvailableEmbassies(embassiesData.embassies);
                                setShowAppointmentScheduling(true);
                                setSelectedEmbassy(application.embassyId || '');
                                if (application.appointmentSlot?.scheduledDate) {
                                  setSelectedDate(new Date(application.appointmentSlot.scheduledDate).toISOString().split('T')[0]);
                                }
                                // Scroll to biometrics schedule section
                                setTimeout(() => {
                                  const element = document.getElementById('biometrics-schedule-section');
                                  if (element) {
                                    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                  }
                                }, 100);
                              } catch (err) {
                                console.error('Failed to load embassies:', err);
                              } finally {
                                setLoadingEmbassies(false);
                              }
                            }
                          }}
                          variant="outline"
                          size="sm"
                          className="bg-white hover:bg-gray-50"
                        >
                          <Calendar className="w-4 h-4 mr-2" />
                          Edit Appointment
                        </Button>
                      </div>
                    ) : (isEditMode && id && (application.appointmentScheduled || !isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt))) ? (
                      <div className="pt-3 border-t">
                        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                          <p className="text-sm text-yellow-800">
                            <strong>Note:</strong> This appointment cannot be changed{!isApplicationEditable(application.status, application.appointmentScheduled ?? undefined, application.submittedAt) ? ' because the application has been submitted to the embassy' : ' once it has been scheduled'}. 
                            Please contact the embassy directly if you need to reschedule or cancel the appointment.
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            )}

              </div>
            )}

          </CardContent>
        </Card>
      </div>
    </AgencyLayout>
  );
};

export default VisaApplicationPage;

