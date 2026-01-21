import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TableRowShimmer } from '@/components/ui/shimmer';
import AgencyLayout from '@/components/AgencyLayout';
import employmentService from '@/services/employmentService';
import type { Seafarer } from '@/services/employmentService';
import { Search, User, Mail, CheckCircle, XCircle, FileCheck, AlertCircle, Loader2 } from 'lucide-react';

const SeafarerValidationPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [seafarer, setSeafarer] = useState<Seafarer | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      setError('Please enter a seafarer unique ID');
      return;
    }

    setLoading(true);
    setError(null);
    setSeafarer(null);

    try {
      const response = await employmentService.searchSeafarerByUniqueId(searchTerm.trim());
      setSeafarer(response.seafarer);
    } catch (err: any) {
      if (err.response?.status === 404) {
        setError('Seafarer not found. Please check the unique ID and try again.');
      } else {
        setError(err.response?.data?.error || 'Failed to search seafarer. Please try again.');
      }
      setSeafarer(null);
    } finally {
      setLoading(false);
    }
  };

  const handleRowClick = (uniqueId: string) => {
    navigate(`/agency/seafarer/${uniqueId}`);
  };

  const getDocumentsStatus = (documents: Seafarer['documents']) => {
    const passport = documents.find(d => d.type === 'PASSPORT');
    const recordBook = documents.find(d => d.type === 'SEAFARERS_RECORD_BOOK');
    const totalCount = [passport, recordBook].filter(Boolean).length;
    return { totalCount, passport, recordBook };
  };

  return (
    <AgencyLayout>
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Seafarer Validation</h1>
          <p className="text-gray-600 text-lg">Search for seafarers by their unique ID to view their profile and documents</p>
        </div>

        {/* Search Card */}
        <Card className="mb-6 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5 text-ocean-blue" />
              Search Seafarer
            </CardTitle>
            <CardDescription>Enter the seafarer's unique ID to search</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input
                placeholder="Enter seafarer unique ID..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setError(null);
                }}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="flex-1 h-11"
                disabled={loading}
              />
              <Button
                onClick={handleSearch}
                disabled={loading || !searchTerm.trim()}
                className="h-11 bg-ocean-blue hover:bg-ocean-blue-dark text-white"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Searching...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Search
                  </>
                )}
              </Button>
            </div>
            {error && (
              <div className="mt-4 p-4 bg-red-50 border-l-4 border-red-500 rounded-r-lg flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                <p className="text-sm font-medium text-red-800">{error}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Results Table */}
        {loading && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Search Results</CardTitle>
            </CardHeader>
            <CardContent>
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
                        Employment Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Email Verified
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Seaman Book
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Documents
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    <TableRowShimmer columns={7} />
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {!loading && seafarer && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Search Results</CardTitle>
            </CardHeader>
            <CardContent>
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
                        Employment Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Email Verified
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Seaman Book
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Documents
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    <tr
                      key={seafarer.id}
                      onClick={() => handleRowClick(seafarer.uniqueId)}
                      className="hover:bg-blue-50 cursor-pointer transition-colors"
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
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {seafarer.seamanBookNumber || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {(() => {
                          const { totalCount } = getDocumentsStatus(seafarer.documents);
                          return (
                            <div className="flex items-center gap-2">
                              <FileCheck className="w-4 h-4 text-gray-400" />
                              <span className="text-sm text-gray-900">
                                {totalCount} document{totalCount !== 1 ? 's' : ''}
                              </span>
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  </tbody>
                </table>
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Tip:</strong> Click on the row to view detailed seafarer information.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {!loading && !seafarer && !error && searchTerm && (
          <Card className="shadow-lg">
            <CardContent className="py-12">
              <div className="text-center">
                <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">No seafarer found</p>
                <p className="text-gray-400 text-sm mt-2">Try searching with a different unique ID</p>
              </div>
            </CardContent>
          </Card>
        )}
    </AgencyLayout>
  );
};

export default SeafarerValidationPage;

