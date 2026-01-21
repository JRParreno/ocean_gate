import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import authService from '@/services/authService';
import documentService from '@/services/documentService';
import employmentService from '@/services/employmentService';
import { getApiUrl } from '@/utils/apiConfig';
import { Upload, FileText, CheckCircle, XCircle, Loader2, User, Calendar, MapPin, BookOpen, GraduationCap, FileCheck, AlertCircle, Info, ArrowLeft, Mail, Shield, TrendingUp, Home, Image as ImageIcon, Camera, Briefcase, Building2 } from 'lucide-react';

const profileSchema = z.object({
  firstName: z.string().optional(),
  middleName: z.string().optional(),
  lastName: z.string().optional(),
  birthday: z.string().optional(),
  address: z.string().optional(),
  seamanBookNumber: z.string().optional(),
  seamanBookIssueDate: z.string().optional(),
  seamanBookExpiryDate: z.string().optional(),
  seamanBookIssuingAuthority: z.string().optional(),
  educationalBackground: z.string().optional(),
  rank: z.enum(['CADETS', 'MESSMAN', 'GALLEY', 'MOTORMAN']).optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const SeafarerProfilePage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [passportFile, setPassportFile] = useState<File | null>(null);
  const [passportDocument, setPassportDocument] = useState<any | null>(null);
  const [recordBookFile, setRecordBookFile] = useState<File | null>(null);
  const [recordBookDocument, setRecordBookDocument] = useState<any | null>(null);
  const [uploadingRecordBook, setUploadingRecordBook] = useState(false);
  const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null);
  const [profilePictureDocument, setProfilePictureDocument] = useState<any | null>(null);
  const [uploadingProfilePicture, setUploadingProfilePicture] = useState(false);
  const [profileData, setProfileData] = useState<any | null>(null);
  const [employmentHistory, setEmploymentHistory] = useState<any[]>([]);
  const [loadingEmploymentHistory, setLoadingEmploymentHistory] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: '',
      middleName: '',
      lastName: '',
      birthday: '',
      address: '',
      seamanBookNumber: '',
      seamanBookIssueDate: '',
      seamanBookExpiryDate: '',
      seamanBookIssuingAuthority: '',
      educationalBackground: '',
      rank: 'CADETS',
    },
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const response = await authService.getProfile();
        setProfileData(response.user);
        
        // Format dates for form inputs
        const user = response.user;
        form.reset({
          firstName: user.firstName || '',
          middleName: user.middleName || '',
          lastName: user.lastName || '',
          birthday: user.birthday ? new Date(user.birthday).toISOString().split('T')[0] : '',
          address: user.address || '',
          seamanBookNumber: user.seamanBookNumber || '',
          seamanBookIssueDate: user.seamanBookIssueDate ? new Date(user.seamanBookIssueDate).toISOString().split('T')[0] : '',
          seamanBookExpiryDate: user.seamanBookExpiryDate ? new Date(user.seamanBookExpiryDate).toISOString().split('T')[0] : '',
          seamanBookIssuingAuthority: user.seamanBookIssuingAuthority || '',
          educationalBackground: user.educationalBackground || '',
          rank: user.rank || 'CADETS',
        });

        // Check if passport, record book, and profile picture documents exist
        if (user.documents && user.documents.length > 0) {
          const passport = user.documents.find((doc: any) => doc.type === 'PASSPORT');
          if (passport) {
            setPassportDocument(passport);
          }
          const recordBook = user.documents.find((doc: any) => doc.type === 'SEAFARERS_RECORD_BOOK');
          if (recordBook) {
            setRecordBookDocument(recordBook);
          }
          const profilePicture = user.documents.find((doc: any) => doc.type === 'PASSPORT_PICTURE');
          if (profilePicture) {
            setProfilePictureDocument(profilePicture);
          }
        }
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    const fetchEmploymentHistory = async () => {
      try {
        setLoadingEmploymentHistory(true);
        const response = await employmentService.getMyEmploymentHistory();
        setEmploymentHistory(response.employmentHistory);
      } catch (err: any) {
        console.error('Failed to load employment history:', err);
      } finally {
        setLoadingEmploymentHistory(false);
      }
    };

    fetchProfile();
    fetchEmploymentHistory();
  }, [form]);

  const onSubmit = async (data: ProfileFormValues) => {
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      await authService.updateProfile(data);
      setSuccess('Profile information saved successfully!');
      setTimeout(() => setSuccess(null), 4000);
      
      // Reload profile data
      const response = await authService.getProfile();
      setProfileData(response.user);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePassportUpload = async () => {
    if (!passportFile) {
      setError('Please select a PDF file to upload');
      return;
    }

    setError(null);
    setSuccess(null);
    setUploading(true);

    try {
      await documentService.uploadDocument(passportFile, 'PASSPORT');
      setSuccess('Passport uploaded successfully! Your document will be reviewed by administrators.');
      setPassportFile(null);
      
      // Clear file input
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
      }
      
      // Reload profile to get updated documents
      const response = await authService.getProfile();
      const user = response.user;
      if (user.documents && user.documents.length > 0) {
        const passport = user.documents.find((doc: any) => doc.type === 'PASSPORT');
        if (passport) {
          setPassportDocument(passport);
        }
        const profilePicture = user.documents.find((doc: any) => doc.type === 'PASSPORT_PICTURE');
        if (profilePicture) {
          setProfilePictureDocument(profilePicture);
        }
      }
      
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to upload passport');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (file.type !== 'application/pdf') {
        setError('Only PDF files are allowed for passport upload');
        e.target.value = ''; // Clear the input
        return;
      }
      
      // Validate file size (5MB limit)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        setError('File size must be less than 5MB');
        e.target.value = ''; // Clear the input
        return;
      }
      
      setPassportFile(file);
      setError(null);
      setSuccess(null);
    }
  };

  const handleRecordBookFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (file.type !== 'application/pdf') {
        setError('Only PDF files are allowed for Seafarer\'s Record Book upload');
        e.target.value = ''; // Clear the input
        return;
      }
      
      // Validate file size (5MB limit)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        setError('File size must be less than 5MB');
        e.target.value = ''; // Clear the input
        return;
      }
      
      setRecordBookFile(file);
      setError(null);
      setSuccess(null);
    }
  };

  const handleRecordBookUpload = async () => {
    if (!recordBookFile) {
      setError('Please select a PDF file to upload');
      return;
    }

    setError(null);
    setSuccess(null);
    setUploadingRecordBook(true);

    try {
      await documentService.uploadDocument(recordBookFile, 'SEAFARERS_RECORD_BOOK');
      setSuccess('Seafarer\'s Record Book uploaded successfully! Your document will be reviewed by administrators.');
      setRecordBookFile(null);
      
      // Clear file input
      const fileInput = document.getElementById('recordBookFile') as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
      }
      
      // Reload profile to get updated record book document
      const response = await authService.getProfile();
      const user = response.user;
      if (user.documents && user.documents.length > 0) {
        const recordBook = user.documents.find((doc: any) => doc.type === 'SEAFARERS_RECORD_BOOK');
        if (recordBook) {
          setRecordBookDocument(recordBook);
        }
      }
      
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to upload Seafarer\'s Record Book');
    } finally {
      setUploadingRecordBook(false);
    }
  };

  const handleProfilePictureFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type (image files)
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        setError('Only image files (JPEG, PNG, WebP) are allowed for profile picture upload');
        e.target.value = ''; // Clear the input
        return;
      }
      
      // Validate file size (5MB limit)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        setError('File size must be less than 5MB');
        e.target.value = ''; // Clear the input
        return;
      }
      
      setProfilePictureFile(file);
      setError(null);
      setSuccess(null);
    }
  };

  const handleProfilePictureUpload = async () => {
    if (!profilePictureFile) {
      setError('Please select an image file to upload');
      return;
    }

    setError(null);
    setSuccess(null);
    setUploadingProfilePicture(true);

    try {
      await documentService.uploadDocument(profilePictureFile, 'PASSPORT_PICTURE');
      setSuccess('Profile picture uploaded successfully!');
      setProfilePictureFile(null);
      
      // Clear file inputs
      const fileInputs = [
        document.getElementById('profilePictureFileSummary') as HTMLInputElement,
        document.getElementById('profilePictureFileMain') as HTMLInputElement,
      ];
      fileInputs.forEach(input => {
        if (input) {
          input.value = '';
        }
      });
      
      // Reload profile to get updated profile picture document
      const response = await authService.getProfile();
      const user = response.user;
      if (user.documents && user.documents.length > 0) {
        const profilePicture = user.documents.find((doc: any) => doc.type === 'PASSPORT_PICTURE');
        if (profilePicture) {
          setProfilePictureDocument(profilePicture);
        }
      }
      
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to upload profile picture');
    } finally {
      setUploadingProfilePicture(false);
    }
  };

  // Calculate profile completion percentage
  const calculateProfileCompletion = () => {
    let completed = 0;
    const total = 5;
    
    if (profileData?.firstName || profileData?.middleName || profileData?.lastName) completed++;
    if (passportDocument) completed++;
    if (recordBookDocument) completed++;
    if (profileData?.seamanBookNumber) completed++;
    if (profileData?.educationalBackground) completed++;
    
    return Math.round((completed / total) * 100);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-blue-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-ocean-blue" />
          <p className="text-ocean-blue font-medium">Loading profile...</p>
        </div>
      </div>
    );
  }

  const completionPercentage = calculateProfileCompletion();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-blue-100">
      <nav className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Link to="/seafarer/dashboard" className="text-gray-600 hover:text-ocean-blue transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <h1 className="text-2xl font-bold text-ocean-blue flex items-center gap-2">
                <span className="text-3xl">🌊</span>
                <span className="hidden sm:inline">Ocean Gate</span>
              </h1>
            </div>
            <div className="flex gap-3 items-center">
              <Link to="/seafarer/dashboard">
                <Button
                  variant="outline"
                  className="border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors shadow-sm hidden sm:flex"
                >
                  <Home className="w-4 h-4 mr-2" />
                  Dashboard
                </Button>
              </Link>
              <div className="hidden md:flex flex-col items-end">
                <span className="text-gray-700 font-medium text-sm">
                  {[user?.firstName, user?.middleName, user?.lastName].filter(Boolean).join(' ') || user?.firstName || user?.email}
                </span>
                {user?.uniqueId && (
                  <span className="text-gray-500 text-xs">ID: {user.uniqueId}</span>
                )}
              </div>
              <div className="md:hidden">
                <span className="text-gray-700 text-sm">
                  {[user?.firstName, user?.middleName, user?.lastName].filter(Boolean).join(' ') || user?.firstName || user?.email}
                </span>
              </div>
              <Button
                onClick={logout}
                variant="outline"
                className="border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        {/* Alert Messages */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-r-lg shadow-md flex items-start gap-3 animate-in slide-in-from-top duration-300">
            <XCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-800">{error}</p>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-red-400 hover:text-red-600 transition-colors"
            >
              <XCircle className="w-4 h-4" />
            </button>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 rounded-r-lg shadow-md flex items-start gap-3 animate-in slide-in-from-top duration-300">
            <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-green-800">{success}</p>
            </div>
            <button
              onClick={() => setSuccess(null)}
              className="text-green-400 hover:text-green-600 transition-colors"
            >
              <XCircle className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Profile Summary Card */}
        <Card className="mb-8 shadow-lg border-2 bg-gradient-to-br from-white to-blue-50/30">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="flex items-start gap-4">
                {profilePictureDocument ? (
                  <div className="relative">
                    <img
                      src={`${getApiUrl().replace('/api', '')}/${profilePictureDocument.filePath.replace(/\\/g, '/')}`}
                      alt="Profile"
                      className="w-20 h-20 rounded-full object-cover border-4 border-ocean-blue shadow-md"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                      }}
                    />
                    <label
                      htmlFor="profilePictureFileSummary"
                      className="absolute bottom-0 right-0 p-1.5 bg-ocean-blue rounded-full cursor-pointer hover:bg-ocean-blue-dark transition-colors shadow-md"
                    >
                      <Camera className="w-4 h-4 text-white" />
                    </label>
                    <input
                      id="profilePictureFileSummary"
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      onChange={handleProfilePictureFileChange}
                      disabled={uploadingProfilePicture}
                      className="hidden"
                    />
                  </div>
                ) : (
                  <div className="relative">
                    <div className="w-20 h-20 bg-gradient-to-br from-ocean-blue to-ocean-blue-dark rounded-full shadow-md flex items-center justify-center">
                      <User className="w-10 h-10 text-white" />
                    </div>
                    <label
                      htmlFor="profilePictureFileSummary"
                      className="absolute -bottom-1 -right-1 p-1.5 bg-ocean-blue rounded-full cursor-pointer hover:bg-ocean-blue-dark transition-colors shadow-md"
                    >
                      <Camera className="w-4 h-4 text-white" />
                    </label>
                    <input
                      id="profilePictureFileSummary"
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      onChange={handleProfilePictureFileChange}
                      disabled={uploadingProfilePicture}
                      className="hidden"
                    />
                  </div>
                )}
                <div className="flex-1">
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-1">
                    {[profileData?.firstName, profileData?.middleName, profileData?.lastName].filter(Boolean).join(' ') || profileData?.firstName || 'Your Profile'}
                  </h1>
                  <p className="text-gray-600 mb-2">Complete your profile to help agencies find you</p>
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    {user?.email && (
                      <div className="flex items-center gap-1.5 text-gray-600">
                        <Mail className="w-4 h-4" />
                        <span>{user.email}</span>
            </div>
                    )}
                    {user?.uniqueId && (
                      <div className="flex items-center gap-1.5 text-gray-600">
                        <Shield className="w-4 h-4" />
                        <span className="font-mono">ID: {user.uniqueId}</span>
            </div>
                    )}
                    {profileData?.rank && (
                      <div className="px-2.5 py-1 bg-blue-100 text-blue-700 rounded-md font-medium text-xs">
                        {profileData.rank}
            </div>
                    )}
            </div>
          </div>
        </div>

              {/* Profile Completion Progress */}
              <div className="flex flex-col items-center md:items-end gap-3 min-w-[200px]">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-ocean-blue" />
                  <span className="text-sm font-medium text-gray-700">Profile Completion</span>
                </div>
                <div className="w-full max-w-[200px]">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-2xl font-bold text-ocean-blue">{completionPercentage}%</span>
                    <span className="text-xs text-gray-500">
                      {Math.round((completionPercentage / 100) * 5)}/5 complete
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-ocean-blue to-ocean-blue-dark rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${completionPercentage}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Completion Checklist */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className={`flex items-center gap-2 p-3 rounded-lg transition-colors ${profileData?.firstName || profileData?.middleName || profileData?.lastName ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
                  <CheckCircle className={`w-5 h-5 flex-shrink-0 ${profileData?.firstName || profileData?.middleName || profileData?.lastName ? 'text-green-600' : 'text-gray-300'}`} />
                  <span className={`text-sm font-medium ${profileData?.firstName || profileData?.middleName || profileData?.lastName ? 'text-green-800' : 'text-gray-500'}`}>Personal Info</span>
                </div>
                <div className={`flex items-center gap-2 p-3 rounded-lg transition-colors ${passportDocument ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
                  <CheckCircle className={`w-5 h-5 flex-shrink-0 ${passportDocument ? 'text-green-600' : 'text-gray-300'}`} />
                  <span className={`text-sm font-medium ${passportDocument ? 'text-green-800' : 'text-gray-500'}`}>Passport</span>
                </div>
                <div className={`flex items-center gap-2 p-3 rounded-lg transition-colors ${recordBookDocument ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
                  <CheckCircle className={`w-5 h-5 flex-shrink-0 ${recordBookDocument ? 'text-green-600' : 'text-gray-300'}`} />
                  <span className={`text-sm font-medium ${recordBookDocument ? 'text-green-800' : 'text-gray-500'}`}>Record Book</span>
                </div>
                <div className={`flex items-center gap-2 p-3 rounded-lg transition-colors ${profileData?.seamanBookNumber ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
                  <CheckCircle className={`w-5 h-5 flex-shrink-0 ${profileData?.seamanBookNumber ? 'text-green-600' : 'text-gray-300'}`} />
                  <span className={`text-sm font-medium ${profileData?.seamanBookNumber ? 'text-green-800' : 'text-gray-500'}`}>Seaman's Book</span>
                </div>
                <div className={`flex items-center gap-2 p-3 rounded-lg transition-colors ${profileData?.educationalBackground ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
                  <CheckCircle className={`w-5 h-5 flex-shrink-0 ${profileData?.educationalBackground ? 'text-green-600' : 'text-gray-300'}`} />
                  <span className={`text-sm font-medium ${profileData?.educationalBackground ? 'text-green-800' : 'text-gray-500'}`}>Education</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-8">
          {/* Personal Information */}
          <Card className="shadow-lg border-2 hover:shadow-xl transition-shadow duration-200">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <User className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Personal Information</CardTitle>
                  <CardDescription className="text-gray-600">Update your basic personal details</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2 text-gray-700">
                            <User className="w-4 h-4" />
                            First Name
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Enter your first name" 
                              className="h-11"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="middleName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2 text-gray-700">
                            <User className="w-4 h-4" />
                            Middle Name
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Enter your middle name (optional)" 
                              className="h-11"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2 text-gray-700">
                            <User className="w-4 h-4" />
                            Last Name
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Enter your last name" 
                              className="h-11"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <FormField
                      control={form.control}
                      name="birthday"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2 text-gray-700">
                            <Calendar className="w-4 h-4" />
                            Date of Birth
                          </FormLabel>
                          <FormControl>
                            <Input 
                              type="date" 
                              className="h-11"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="rank"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2 text-gray-700">
                          <Shield className="w-4 h-4" />
                          Rank / Position
                        </FormLabel>
                        <FormControl>
                          <select
                            className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            {...field}
                          >
                            <option value="CADETS">Cadets</option>
                            <option value="MESSMAN">Messman</option>
                            <option value="GALLEY">Galley</option>
                            <option value="MOTORMAN">Motorman</option>
                          </select>
                        </FormControl>
                        <p className="text-xs text-gray-500 mt-1">
                          Select your current rank or position
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2 text-gray-700">
                          <MapPin className="w-4 h-4" />
                          Address
                        </FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter your complete address (street, city, province, zip code)" 
                            className="min-h-[100px]"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end pt-2">
                    <Button 
                      type="submit" 
                      disabled={saving} 
                      className="min-w-[180px] h-11 bg-ocean-blue hover:bg-ocean-blue-dark text-white shadow-md hover:shadow-lg transition-all"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Save Personal Information
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>

          {/* Profile Picture Upload */}
          <Card className="shadow-lg border-2 hover:shadow-xl transition-shadow duration-200">
            <CardHeader className="bg-gradient-to-r from-pink-50 to-rose-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-pink-100 rounded-lg">
                  <Camera className="w-5 h-5 text-pink-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Profile Picture</CardTitle>
                  <CardDescription className="text-gray-600">Upload your passport-size profile picture (JPEG, PNG, or WebP)</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-5">
              {profilePictureDocument && (
                <div className="p-5 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-lg shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="text-base font-semibold text-green-800">Profile Picture Uploaded Successfully</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <img
                          src={`${getApiUrl().replace('/api', '')}/${profilePictureDocument.filePath.replace(/\\/g, '/')}`}
                          alt="Profile"
                          className="w-16 h-16 rounded-full object-cover border-2 border-green-300"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                          }}
                        />
                        <div>
                          <div className="flex items-center gap-2 text-sm text-green-700 mb-1">
                            <FileText className="w-4 h-4" />
                            <p className="font-medium">{profilePictureDocument.fileName}</p>
                          </div>
                          <p className="text-xs text-green-600">
                            Uploaded on {new Date(profilePictureDocument.uploadedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 hover:border-ocean-blue transition-colors bg-gray-50/50">
                <div className="flex flex-col items-center justify-center text-center space-y-4">
                  <div className="p-4 bg-pink-100 rounded-full">
                    <ImageIcon className="w-8 h-8 text-pink-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-1">
                      {profilePictureFile ? profilePictureFile.name : 'Choose an image file or drag it here'}
                    </p>
                    <p className="text-xs text-gray-500 mb-4">
                      Only image files (JPEG, PNG, WebP) are accepted. Maximum file size: 5MB. Recommended: Passport-size photo.
                    </p>
                    <label className="cursor-pointer">
                      <span className="inline-flex items-center px-4 py-2 bg-ocean-blue text-white rounded-lg hover:bg-ocean-blue-dark transition-colors shadow-md hover:shadow-lg">
                        <ImageIcon className="w-4 h-4 mr-2" />
                        {profilePictureFile ? 'Change Picture' : 'Select Image File'}
                      </span>
                      <Input
                        id="profilePictureFileMain"
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        onChange={handleProfilePictureFileChange}
                        disabled={uploadingProfilePicture}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {profilePictureFile && (
                    <div className="w-full">
                      <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200">
                        <div className="flex items-center gap-2">
                          <ImageIcon className="w-5 h-5 text-ocean-blue" />
                          <span className="text-sm font-medium text-gray-700">{profilePictureFile.name}</span>
                          <span className="text-xs text-gray-500">
                            ({(profilePictureFile.size / 1024 / 1024).toFixed(2)} MB)
                          </span>
                        </div>
                        <Button
                          onClick={handleProfilePictureUpload}
                          disabled={uploadingProfilePicture}
                          className="bg-ocean-blue hover:bg-ocean-blue-dark text-white shadow-md"
                        >
                          {uploadingProfilePicture ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload className="w-4 h-4 mr-2" />
                              Upload Now
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <Info className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-blue-700">
                  <strong>Note:</strong> Upload a passport-size photo (2x2 inches) with a clear, professional appearance. This picture will be used for your profile display.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Passport Upload */}
          <Card className="shadow-lg border-2 hover:shadow-xl transition-shadow duration-200">
            <CardHeader className="bg-gradient-to-r from-yellow-50 to-amber-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <FileCheck className="w-5 h-5 text-yellow-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Passport Document</CardTitle>
                  <CardDescription className="text-gray-600">Upload your passport in PDF format</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-5">
              {passportDocument && (
                <div className="p-5 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-lg shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="text-base font-semibold text-green-800">Passport Uploaded Successfully</p>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-green-700 mb-1">
                        <FileText className="w-4 h-4" />
                        <p className="font-medium">{passportDocument.fileName}</p>
                      </div>
                      <p className="text-xs text-green-600">
                        Uploaded on {new Date(passportDocument.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 hover:border-ocean-blue transition-colors bg-gray-50/50">
                <div className="flex flex-col items-center justify-center text-center space-y-4">
                  <div className="p-4 bg-blue-100 rounded-full">
                    <Upload className="w-8 h-8 text-ocean-blue" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-1">
                      {passportFile ? passportFile.name : 'Choose a PDF file or drag it here'}
                    </p>
                    <p className="text-xs text-gray-500 mb-4">
                      Only PDF files are accepted. Maximum file size: 5MB
                    </p>
                    <label className="cursor-pointer">
                      <span className="inline-flex items-center px-4 py-2 bg-ocean-blue text-white rounded-lg hover:bg-ocean-blue-dark transition-colors shadow-md hover:shadow-lg">
                        <FileText className="w-4 h-4 mr-2" />
                        {passportFile ? 'Change File' : 'Select PDF File'}
                      </span>
                      <Input
                        type="file"
                        accept="application/pdf"
                        onChange={handleFileChange}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {passportFile && (
                    <div className="w-full">
                      <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200">
                        <div className="flex items-center gap-2">
                          <FileText className="w-5 h-5 text-ocean-blue" />
                          <span className="text-sm font-medium text-gray-700">{passportFile.name}</span>
                          <span className="text-xs text-gray-500">
                            ({(passportFile.size / 1024 / 1024).toFixed(2)} MB)
                          </span>
                        </div>
                        <Button
                          onClick={handlePassportUpload}
                          disabled={uploading}
                          className="bg-ocean-blue hover:bg-ocean-blue-dark text-white shadow-md"
                        >
                          {uploading ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload className="w-4 h-4 mr-2" />
                              Upload Now
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <Info className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-blue-700">
                  <strong>Note:</strong> Make sure your passport is valid and clearly readable.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Seaman's Book Details */}
          <Card className="shadow-lg border-2 hover:shadow-xl transition-shadow duration-200">
            <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <BookOpen className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Seaman's Book Details</CardTitle>
                  <CardDescription className="text-gray-600">Enter your seaman's book information</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <FormField
                      control={form.control}
                      name="seamanBookNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2 text-gray-700">
                            <BookOpen className="w-4 h-4" />
                            Seaman's Book Number
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Enter your seaman's book number" 
                              className="h-11"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="seamanBookIssuingAuthority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-gray-700">Issuing Authority</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., DMW, MARINA, etc." 
                              className="h-11"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <FormField
                      control={form.control}
                      name="seamanBookIssueDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2 text-gray-700">
                            <Calendar className="w-4 h-4" />
                            Issue Date
                          </FormLabel>
                          <FormControl>
                            <Input 
                              type="date" 
                              className="h-11"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="seamanBookExpiryDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2 text-gray-700">
                            <Calendar className="w-4 h-4" />
                            Expiry Date
                          </FormLabel>
                          <FormControl>
                            <Input 
                              type="date" 
                              className="h-11"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button 
                      type="submit" 
                      disabled={saving} 
                      className="min-w-[200px] h-11 bg-ocean-blue hover:bg-ocean-blue-dark text-white shadow-md hover:shadow-lg transition-all"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Save Seaman's Book Details
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>

          {/* Seafarer's Record Book Upload */}
          <Card className="shadow-lg border-2 hover:shadow-xl transition-shadow duration-200">
            <CardHeader className="bg-gradient-to-r from-teal-50 to-cyan-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-100 rounded-lg">
                  <BookOpen className="w-5 h-5 text-teal-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Seafarer's Record Book</CardTitle>
                  <CardDescription className="text-gray-600">Upload your Seafarer's Record Book in PDF format</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-5">
              {recordBookDocument && (
                <div className="p-5 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-lg shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="text-base font-semibold text-green-800">Seafarer's Record Book Uploaded Successfully</p>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-green-700 mb-1">
                        <FileText className="w-4 h-4" />
                        <p className="font-medium">{recordBookDocument.fileName}</p>
                      </div>
                      <p className="text-xs text-green-600">
                        Uploaded on {new Date(recordBookDocument.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 hover:border-ocean-blue transition-colors bg-gray-50/50">
                <div className="flex flex-col items-center justify-center text-center space-y-4">
                  <div className="p-4 bg-blue-100 rounded-full">
                    <Upload className="w-8 h-8 text-ocean-blue" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-1">
                      {recordBookFile ? recordBookFile.name : 'Choose a PDF file or drag it here'}
                    </p>
                    <p className="text-xs text-gray-500 mb-4">
                      Only PDF files are accepted. Maximum file size: 5MB
                    </p>
                    <label className="cursor-pointer">
                      <span className="inline-flex items-center px-4 py-2 bg-ocean-blue text-white rounded-lg hover:bg-ocean-blue-dark transition-colors shadow-md hover:shadow-lg">
                        <FileText className="w-4 h-4 mr-2" />
                        {recordBookFile ? 'Change File' : 'Select PDF File'}
                      </span>
                      <Input
                        id="recordBookFile"
                        type="file"
                        accept="application/pdf"
                        onChange={handleRecordBookFileChange}
                        disabled={uploadingRecordBook}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {recordBookFile && (
                    <div className="w-full">
                      <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200">
                        <div className="flex items-center gap-2">
                          <FileText className="w-5 h-5 text-ocean-blue" />
                          <span className="text-sm font-medium text-gray-700">{recordBookFile.name}</span>
                          <span className="text-xs text-gray-500">
                            ({(recordBookFile.size / 1024 / 1024).toFixed(2)} MB)
                          </span>
                        </div>
                        <Button
                          onClick={handleRecordBookUpload}
                          disabled={uploadingRecordBook}
                          className="bg-ocean-blue hover:bg-ocean-blue-dark text-white shadow-md"
                        >
                          {uploadingRecordBook ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload className="w-4 h-4 mr-2" />
                              Upload Now
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <Info className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-blue-700">
                  <strong>Note:</strong> Make sure your Seafarer's Record Book is valid and clearly readable.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Educational Background */}
          <Card className="shadow-lg border-2 hover:shadow-xl transition-shadow duration-200">
            <CardHeader className="bg-gradient-to-r from-indigo-50 to-blue-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 rounded-lg">
                  <GraduationCap className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Educational Background</CardTitle>
                  <CardDescription className="text-gray-600">List your educational qualifications and certifications</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <FormField
                    control={form.control}
                    name="educationalBackground"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2 text-gray-700">
                          <GraduationCap className="w-4 h-4" />
                          Educational Background
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter your educational qualifications, certifications, training courses, and other relevant educational background. For example:&#10;&#10;• Bachelor of Science in Marine Engineering, [University Name], [Year]&#10;• STCW Basic Safety Training, [Training Center], [Year]&#10;• Engine Room Resource Management Certificate, [Institution], [Year]"
                            className="min-h-[180px] text-sm leading-relaxed"
                            {...field}
                          />
                        </FormControl>
                        <p className="text-xs text-gray-500 mt-1">
                          Include degrees, certifications, training courses, and any relevant educational achievements.
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end pt-2">
                    <Button 
                      type="submit" 
                      disabled={saving} 
                      className="min-w-[220px] h-11 bg-ocean-blue hover:bg-ocean-blue-dark text-white shadow-md hover:shadow-lg transition-all"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Save Educational Background
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>

          {/* Employment History */}
          <Card className="shadow-lg border-2 hover:shadow-xl transition-shadow duration-200">
            <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <Briefcase className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <CardTitle className="text-xl text-gray-800">Employment History</CardTitle>
                  <CardDescription className="text-gray-600">View your employment records with manning agencies</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {loadingEmploymentHistory ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-ocean-blue" />
                </div>
              ) : employmentHistory.length === 0 ? (
                <div className="text-center py-8">
                  <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">No employment history found</p>
                  <p className="text-gray-400 text-xs mt-1">Your employment records will appear here once you are hired by a manning agency</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {employmentHistory.map((employment) => (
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
                                <span>Confirmed: {new Date(employment.confirmedAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                })}</span>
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
                              <Calendar className="w-3 h-3" />
                              <span>Record created: {new Date(employment.createdAt).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                              })}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default SeafarerProfilePage;

