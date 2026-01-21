import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import embassyService from '@/services/embassyService';
import appointmentService from '@/services/appointmentService';
import type { VisaApplication } from '@/services/visaService';
import type { AppointmentSlot } from '@/services/appointmentService';
import { useAuth } from '@/contexts/AuthContext';
import {
  Loader2,
  Globe,
  FileText,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Eye,
  Filter,
  Plus,
  Users,
  CalendarDays,
  CheckCircle2,
  X,
  User,
  Building2,
  LogOut,
} from 'lucide-react';

const EmbassyDashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  
  // Applications
  const [applications, setApplications] = useState<VisaApplication[]>([]);
  const [filteredApplications, setFilteredApplications] = useState<VisaApplication[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Appointments
  const [appointments, setAppointments] = useState<AppointmentSlot[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Statistics
  const [stats, setStats] = useState({
    totalApplications: 0,
    pendingReview: 0,
    approved: 0,
    rejected: 0,
    todayAppointments: 0,
    upcomingAppointments: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterApplications();
  }, [applications, statusFilter, searchTerm]);

  useEffect(() => {
    fetchAppointments(selectedDate);
  }, [selectedDate]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await embassyService.getApplications();
      setApplications(data.applications);
      calculateStats(data.applications);
    } catch (error) {
      console.error('Failed to fetch applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAppointments = async (date?: string) => {
    try {
      setLoadingAppointments(true);
      const params: any = {};
      if (date) {
        params.date = date;
      }
      const data = await appointmentService.getEmbassyAppointments(params);
      setAppointments(data.appointments || []);
      
      // Calculate appointment stats
      const today = new Date().toISOString().split('T')[0];
      const todayApps = data.appointments.filter((apt: AppointmentSlot) => 
        apt.scheduledDate.split('T')[0] === today && 
        ['BOOKED', 'CONFIRMED', 'COMPLETED'].includes(apt.status)
      );
      
      const upcomingApps = data.appointments.filter((apt: AppointmentSlot) => 
        new Date(apt.scheduledDate) > new Date() && 
        ['BOOKED', 'CONFIRMED'].includes(apt.status)
      );
      
      setStats(prev => ({
        ...prev,
        todayAppointments: todayApps.length,
        upcomingAppointments: upcomingApps.length,
      }));
    } catch (error) {
      console.error('Failed to fetch appointments:', error);
    } finally {
      setLoadingAppointments(false);
    }
  };

  const calculateStats = (apps: VisaApplication[]) => {
    const pending = apps.filter(app => 
      ['SUBMITTED_TO_EMBASSY', 'UNDER_REVIEW'].includes(app.status)
    ).length;
    const approved = apps.filter(app => 
      ['APPROVED', 'ISSUED', 'COLLECTED'].includes(app.status)
    ).length;
    const rejected = apps.filter(app => app.status === 'REJECTED').length;

    setStats(prev => ({
      ...prev,
      totalApplications: apps.length,
      pendingReview: pending,
      approved,
      rejected,
    }));
  };

  const filterApplications = () => {
    let filtered = [...applications];

    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(app => app.status === statusFilter);
    }

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(app => 
        app.referenceNumber?.toLowerCase().includes(search) ||
        app.seafarer?.name?.toLowerCase().includes(search) ||
        app.seafarer?.uniqueId.toLowerCase().includes(search) ||
        app.country.toLowerCase().includes(search) ||
        app.agency?.companyName.toLowerCase().includes(search)
      );
    }

    setFilteredApplications(filtered);
  };


  const handleUpdateAppointmentStatus = async (id: string, status: string) => {
    try {
      await appointmentService.updateAppointmentStatus(id, status as any);
      fetchAppointments(selectedDate);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to update appointment status');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { bg: string; text: string; icon: any }> = {
      DRAFT: { bg: 'bg-gray-100', text: 'text-gray-800', icon: FileText },
      PENDING_DOCUMENTS: { bg: 'bg-yellow-100', text: 'text-yellow-800', icon: AlertCircle },
      DOCUMENTS_SUBMITTED: { bg: 'bg-blue-100', text: 'text-blue-800', icon: FileText },
      BIOMETRICS_PENDING: { bg: 'bg-orange-100', text: 'text-orange-800', icon: Clock },
      BIOMETRICS_COLLECTED: { bg: 'bg-purple-100', text: 'text-purple-800', icon: CheckCircle },
      SUBMITTED_TO_EMBASSY: { bg: 'bg-indigo-100', text: 'text-indigo-800', icon: Globe },
      UNDER_REVIEW: { bg: 'bg-blue-100', text: 'text-blue-800', icon: Clock },
      APPROVED: { bg: 'bg-green-100', text: 'text-green-800', icon: CheckCircle },
      REJECTED: { bg: 'bg-red-100', text: 'text-red-800', icon: XCircle },
      ISSUED: { bg: 'bg-emerald-100', text: 'text-emerald-800', icon: CheckCircle2 },
      COLLECTED: { bg: 'bg-teal-100', text: 'text-teal-800', icon: CheckCircle2 },
      CANCELLED: { bg: 'bg-gray-100', text: 'text-gray-800', icon: X },
    };
    
    const config = statusConfig[status] || { bg: 'bg-gray-100', text: 'text-gray-800', icon: FileText };
    const Icon = config.icon;
    
    return (
      <span className={`px-3 py-1 text-xs font-semibold rounded-full ${config.bg} ${config.text} flex items-center gap-1 w-fit`}>
        <Icon className="w-3 h-3" />
        {status.replace(/_/g, ' ')}
      </span>
    );
  };

  const getAppointmentStatusBadge = (status: string) => {
    const statusConfig: Record<string, { bg: string; text: string }> = {
      AVAILABLE: { bg: 'bg-blue-100', text: 'text-blue-800' },
      BOOKED: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      CONFIRMED: { bg: 'bg-green-100', text: 'text-green-800' },
      COMPLETED: { bg: 'bg-teal-100', text: 'text-teal-800' },
      CANCELLED: { bg: 'bg-gray-100', text: 'text-gray-800' },
      NO_SHOW: { bg: 'bg-red-100', text: 'text-red-800' },
    };
    
    const config = statusConfig[status] || { bg: 'bg-gray-100', text: 'text-gray-800' };
    
    return (
      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${config.bg} ${config.text}`}>
        {status.replace(/_/g, ' ')}
      </span>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateString: string, timeString: string) => {
    const date = new Date(dateString);
    return `${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at ${timeString}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-green-100 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">🏛️ Embassy Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Welcome, {user?.name || user?.email} - {user?.country || ''}
            </p>
          </div>
          <Button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            variant="outline"
            className="flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-500">Total Applications</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalApplications}</p>
                  <p className="text-xs text-gray-500">Visa applications</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-500">Pending Review</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Clock className="w-6 h-6 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.pendingReview}</p>
                  <p className="text-xs text-gray-500">Awaiting review</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-500">Today's Appointments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <CalendarDays className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.todayAppointments}/10</p>
                  <p className="text-xs text-gray-500">Booked (Max: 10 per day)</p>
                  <p className="text-xs text-green-600 mt-1">{Math.max(0, 10 - stats.todayAppointments)} slots available</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-500">Upcoming Appointments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Calendar className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.upcomingAppointments}</p>
                  <p className="text-xs text-gray-500">Scheduled this week</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Appointments Section */}
        <Card className="shadow-lg">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Calendar className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Appointment Management</CardTitle>
                  <CardDescription>
                    View and manage face-to-face appointments. Slots are automatically available during business hours (9 AM - 5 PM, Mon-Fri) with a maximum of 10 appointments per day.
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {/* Info Alert */}
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Automatic Slot Generation:</strong> Appointment slots are automatically generated for business days (Monday-Friday) during business hours (9:00 AM - 5:00 PM) with 30-minute intervals. Maximum 10 appointments per day. No manual slot creation needed.
              </p>
            </div>

            {/* Date Filter with Availability Info */}
            <div className="mb-4 flex items-center gap-4 flex-wrap">
              <label className="text-sm font-medium text-gray-700">View Appointments for:</label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-auto"
                min={new Date().toISOString().split('T')[0]}
              />
              <div className="text-sm text-gray-600">
                {(() => {
                  const selectedDateObj = new Date(selectedDate);
                  const dayOfWeek = selectedDateObj.getDay();
                  if (dayOfWeek === 0 || dayOfWeek === 6) {
                    return <span className="text-orange-600 font-medium">Weekend - No appointments available (Business days only: Mon-Fri)</span>;
                  }
                  const booked = appointments.filter(apt => 
                    ['BOOKED', 'CONFIRMED', 'COMPLETED'].includes(apt.status)
                  ).length;
                  const available = 10 - booked;
                  return (
                    <span>
                      <strong>{booked}/10</strong> booked, <strong className="text-green-600">{available}</strong> slots available
                    </span>
                  );
                })()}
              </div>
            </div>

            {/* Appointments List */}
            {loadingAppointments ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-green-600" />
              </div>
            ) : appointments.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-2">No appointments booked for this date</p>
                <p className="text-sm text-gray-400">
                  {(() => {
                    const selectedDateObj = new Date(selectedDate);
                    const dayOfWeek = selectedDateObj.getDay();
                    if (dayOfWeek === 0 || dayOfWeek === 6) {
                      return 'Weekends are not available for appointments (Business days only: Monday-Friday)';
                    }
                    return 'All 10 appointment slots are available for booking';
                  })()}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {appointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="p-4 border border-gray-200 rounded-lg hover:border-green-300 transition-colors bg-white"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Clock className="w-4 h-4 text-gray-400" />
                          <span className="font-semibold text-gray-900">
                            {formatDateTime(apt.scheduledDate, apt.scheduledTime)}
                          </span>
                          <span className="text-sm text-gray-500">({apt.duration} min)</span>
                          {getAppointmentStatusBadge(apt.status)}
                        </div>
                        
                        {apt.visaApplication ? (
                          <div className="mt-3 space-y-2 pl-7">
                            <div className="flex items-center gap-2 text-sm">
                              <User className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-700">
                                <strong>Seafarer:</strong> {apt.visaApplication.seafarer?.name || 'N/A'} 
                                ({apt.visaApplication.seafarer?.uniqueId || 'N/A'})
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <Building2 className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-700">
                                <strong>Agency:</strong> {apt.visaApplication.agency?.companyName || 'N/A'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <FileText className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-700">
                                <strong>Application:</strong> {apt.visaApplication.referenceNumber || apt.visaApplication.id}
                              </span>
                              <span className="text-gray-500">
                                - {apt.visaApplication.country} {apt.visaApplication.visaType}
                              </span>
                            </div>
                          </div>
                        ) : null}
                        
                        {apt.notes && (
                          <p className="text-sm text-gray-600 pl-7 mt-2 italic">Note: {apt.notes}</p>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {apt.status === 'BOOKED' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUpdateAppointmentStatus(apt.id, 'CONFIRMED')}
                              className="text-green-600 border-green-600 hover:bg-green-50"
                            >
                              Confirm
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUpdateAppointmentStatus(apt.id, 'CANCELLED')}
                              className="text-red-600 border-red-600 hover:bg-red-50"
                            >
                              Cancel
                            </Button>
                          </>
                        )}
                        {apt.status === 'CONFIRMED' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUpdateAppointmentStatus(apt.id, 'COMPLETED')}
                              className="text-blue-600 border-blue-600 hover:bg-blue-50"
                            >
                              Mark Completed
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUpdateAppointmentStatus(apt.id, 'NO_SHOW')}
                              className="text-orange-600 border-orange-600 hover:bg-orange-50"
                            >
                              No Show
                            </Button>
                          </>
                        )}
                        {apt.visaApplication && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(`/embassy/applications/${apt.visaApplication!.id}`)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Visa Applications Section */}
        <Card className="shadow-lg">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Visa Applications</CardTitle>
                  <CardDescription>Review and process visa applications</CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {/* Filters */}
            <div className="mb-4 flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search by reference, seafarer name/ID, country, or agency..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Status</option>
                  <option value="SUBMITTED_TO_EMBASSY">Submitted</option>
                  <option value="UNDER_REVIEW">Under Review</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                  <option value="ISSUED">Issued</option>
                  <option value="COLLECTED">Collected</option>
                </select>
              </div>
            </div>

            {/* Applications List */}
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              </div>
            ) : filteredApplications.length === 0 ? (
              <p className="text-center py-8 text-gray-500">
                {applications.length === 0 ? 'No visa applications found' : 'No applications match your filters'}
              </p>
            ) : (
              <div className="space-y-3">
                {filteredApplications.map((app) => (
                  <div
                    key={app.id}
                    className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors bg-white cursor-pointer"
                    onClick={() => navigate(`/embassy/applications/${app.id}`)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          {getStatusBadge(app.status)}
                          <span className="text-sm text-gray-500">
                            Ref: {app.referenceNumber || app.id.slice(0, 8)}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-700 mt-3">
                          <div className="flex items-center gap-2">
                            <Globe className="w-4 h-4 text-gray-400" />
                            <span>
                              <strong>{app.country}</strong> - {app.visaType} Visa
                            </span>
                          </div>
                          {app.seafarer && (
                            <div className="flex items-center gap-2">
                              <Users className="w-4 h-4 text-gray-400" />
                              <span>
                                {[app.seafarer.firstName, app.seafarer.middleName, app.seafarer.lastName].filter(Boolean).join(' ') || app.seafarer.firstName || 'N/A'} ({app.seafarer.uniqueId})
                              </span>
                            </div>
                          )}
                          {app.agency && (
                            <div className="flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-gray-400" />
                              <span>{app.agency.companyName}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-gray-400" />
                            <span>Applied: {formatDate(app.applicationDate)}</span>
                          </div>
                        </div>
                        
                        {app.appointmentSlot && (
                          <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-sm">
                            <Calendar className="w-4 h-4 inline mr-1 text-green-600" />
                            <span className="text-green-800">
                              Appointment: {formatDateTime(app.appointmentSlot.scheduledDate, app.appointmentSlot.scheduledTime)}
                            </span>
                          </div>
                        )}
                      </div>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/embassy/applications/${app.id}`);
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
    </div>
  );
};

export default EmbassyDashboardPage;
