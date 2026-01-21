import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AgencyLayout from '@/components/AgencyLayout';
import biometricsService from '@/services/biometricsService';
import employmentService from '@/services/employmentService';
import { ArrowLeft, Upload, Loader2, CheckCircle, AlertCircle, Fingerprint, Image, FileSignature } from 'lucide-react';
import { getApiUrl } from '@/utils/apiConfig';

const BiometricsCollectionPage = () => {
  const { uniqueId } = useParams<{ uniqueId: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetchingSeafarer, setFetchingSeafarer] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [seafarer, setSeafarer] = useState<any>(null);
  const [existingBiometrics, setExistingBiometrics] = useState<any>(null);

  // File states
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [fingerprintFile, setFingerprintFile] = useState<File | null>(null);

  // Preview states
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [signaturePreview, setSignaturePreview] = useState<string | null>(null);
  const [fingerprintPreview, setFingerprintPreview] = useState<string | null>(null);

  useEffect(() => {
    const fetchSeafarer = async () => {
      if (!uniqueId) {
        setError('Invalid seafarer ID');
        setFetchingSeafarer(false);
        return;
      }

      try {
        setFetchingSeafarer(true);
        const response = await employmentService.searchSeafarerByUniqueId(uniqueId);
        setSeafarer(response.seafarer);

        // Try to fetch existing biometrics
        try {
          const bioResponse = await biometricsService.getBiometricsBySeafarer(response.seafarer.id);
          setExistingBiometrics(bioResponse.biometrics);
          
          // Set previews from existing biometrics
          if (bioResponse.biometrics.photoPath) {
            const apiUrl = getApiUrl();
            setPhotoPreview(`${apiUrl.replace('/api', '')}/${bioResponse.biometrics.photoPath}`);
          }
          if (bioResponse.biometrics.signaturePath) {
            const apiUrl = getApiUrl();
            setSignaturePreview(`${apiUrl.replace('/api', '')}/${bioResponse.biometrics.signaturePath}`);
          }
          if (bioResponse.biometrics.fingerprintData) {
            const apiUrl = getApiUrl();
            setFingerprintPreview(`${apiUrl.replace('/api', '')}/${bioResponse.biometrics.fingerprintData}`);
          }
        } catch (err) {
          // No existing biometrics, that's okay
          console.log('No existing biometrics found');
        }
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load seafarer details');
      } finally {
        setFetchingSeafarer(false);
      }
    };

    fetchSeafarer();
  }, [uniqueId]);

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'photo' | 'signature' | 'fingerprint'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type (images only)
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (JPEG, PNG, or WebP)');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    setError(null);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      if (type === 'photo') {
        setPhotoFile(file);
        setPhotoPreview(result);
      } else if (type === 'signature') {
        setSignatureFile(file);
        setSignaturePreview(result);
      } else if (type === 'fingerprint') {
        setFingerprintFile(file);
        setFingerprintPreview(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!seafarer) {
      setError('Seafarer information not loaded');
      return;
    }

    // At least one file should be uploaded
    if (!photoFile && !signatureFile && !fingerprintFile) {
      setError('Please upload at least one biometric image (photo, signature, or fingerprint)');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await biometricsService.collectBiometrics(seafarer.id, {
        photo: photoFile || undefined,
        signature: signatureFile || undefined,
        fingerprint: fingerprintFile || undefined,
      });

      setSuccess('Biometrics collected successfully!');
      
      // Redirect after 2 seconds
      setTimeout(() => {
        navigate(`/agency/seafarer/${uniqueId}`);
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to collect biometrics');
    } finally {
      setLoading(false);
    }
  };

  if (fetchingSeafarer) {
    return (
      <AgencyLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-orange-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading seafarer information...</p>
          </div>
        </div>
      </AgencyLayout>
    );
  }

  return (
    <AgencyLayout>
      <div className="max-w-4xl mx-auto">
        <Button onClick={() => navigate(-1)} variant="outline" className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <Card className="shadow-lg">
          <CardHeader className="bg-gradient-to-r from-orange-50 to-amber-50 border-b">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Fingerprint className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <CardTitle className="text-xl text-gray-800">Biometrics Collection</CardTitle>
                <CardDescription>
                  {seafarer 
                    ? `Collect biometrics for ${[seafarer.firstName, seafarer.middleName, seafarer.lastName].filter(Boolean).join(' ') || seafarer.firstName || seafarer.email || seafarer.uniqueId}` 
                    : 'Collect biometrics'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start gap-2">
                <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            {success && (
              <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-start gap-2">
                <CheckCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <p className="text-sm">{success}</p>
              </div>
            )}

            {existingBiometrics && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 text-blue-700 rounded-lg">
                <p className="text-sm">
                  <strong>Note:</strong> Existing biometrics found. Uploading new images will update the existing biometrics.
                  Biometrics expire 3 years from collection date.
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Photo Upload */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <Image className="w-4 h-4" />
                  Photo <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="cursor-pointer">
                      <span className="inline-flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                        {photoFile ? photoFile.name : 'Select Photo (JPEG, PNG, WebP)'}
                      </span>
                      <Input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        onChange={(e) => handleFileChange(e, 'photo')}
                        disabled={loading}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {photoPreview && (
                    <div className="w-32 h-32 border border-gray-300 rounded-lg overflow-hidden">
                      <img
                        src={photoPreview}
                        alt="Photo preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500">Maximum file size: 5MB</p>
              </div>

              {/* Signature Upload */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <FileSignature className="w-4 h-4" />
                  Signature
                </label>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="cursor-pointer">
                      <span className="inline-flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                        {signatureFile ? signatureFile.name : 'Select Signature (JPEG, PNG, WebP)'}
                      </span>
                      <Input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        onChange={(e) => handleFileChange(e, 'signature')}
                        disabled={loading}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {signaturePreview && (
                    <div className="w-32 h-32 border border-gray-300 rounded-lg overflow-hidden">
                      <img
                        src={signaturePreview}
                        alt="Signature preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500">Maximum file size: 5MB</p>
              </div>

              {/* Fingerprint Upload */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <Fingerprint className="w-4 h-4" />
                  Fingerprint Scan
                </label>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="cursor-pointer">
                      <span className="inline-flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                        {fingerprintFile ? fingerprintFile.name : 'Select Fingerprint Image (JPEG, PNG, WebP)'}
                      </span>
                      <Input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        onChange={(e) => handleFileChange(e, 'fingerprint')}
                        disabled={loading}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {fingerprintPreview && (
                    <div className="w-32 h-32 border border-gray-300 rounded-lg overflow-hidden">
                      <img
                        src={fingerprintPreview}
                        alt="Fingerprint preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500">Maximum file size: 5MB</p>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  type="submit"
                  disabled={loading || (!photoFile && !signatureFile && !fingerprintFile)}
                  className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Collecting...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Collect Biometrics
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(-1)}
                  disabled={loading}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AgencyLayout>
  );
};

export default BiometricsCollectionPage;

