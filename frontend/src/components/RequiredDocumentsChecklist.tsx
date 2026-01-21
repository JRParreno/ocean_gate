import React from 'react';
import { CheckCircle, XCircle, AlertCircle, FileText, ExternalLink, Download, Eye } from 'lucide-react';
import { Button } from './ui/button';
import { getApiUrl } from '@/utils/apiConfig';

export interface DocumentStatus {
  type: 'PASSPORT' | 'SEAFARERS_RECORD_BOOK' | 'CONTRACT' | 'GUARANTEE_LETTER' | 'INVITATION_LETTER' | 'VISA_PHOTO';
  uploaded: boolean;
  verified: boolean;
  fileName?: string;
  uploadedAt?: string;
  verifiedAt?: string;
  documentId?: string;
  filePath?: string;
}

interface RequiredDocumentsChecklistProps {
  documents: DocumentStatus[];
  isValid?: boolean;
  missing?: string[];
  unverified?: string[];
  showDetails?: boolean;
  seafarerUniqueId?: string;
  onNavigateToProfile?: () => void;
  allowDownload?: boolean; // New prop to enable download/view buttons
}

const RequiredDocumentsChecklist: React.FC<RequiredDocumentsChecklistProps> = ({
  documents,
  isValid,
  missing,
  unverified,
  showDetails = false,
  seafarerUniqueId,
  onNavigateToProfile,
  allowDownload = false,
}) => {
  const getDocumentUrl = (filePath?: string): string | null => {
    if (!filePath) return null;
    // Remove /api from the API URL and construct the uploads URL
    const apiUrl = getApiUrl();
    const baseUrl = apiUrl.replace('/api', '');
    // filePath should be relative to uploads folder, e.g., "uploads/2024/01/file.pdf"
    // We need to construct: http://localhost:3001/uploads/2024/01/file.pdf
    if (filePath.startsWith('uploads/')) {
      return `${baseUrl}/${filePath}`;
    }
    // If it doesn't start with uploads, assume it's already a full path
    return `${baseUrl}/uploads/${filePath}`;
  };

  const handleViewDocument = (filePath?: string, fileName?: string) => {
    const url = getDocumentUrl(filePath);
    if (url) {
      window.open(url, '_blank');
    }
  };

  const handleDownloadDocument = (filePath?: string, fileName?: string) => {
    const url = getDocumentUrl(filePath);
    if (url) {
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName || 'document';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };
  const getDocumentLabel = (type: string): string => {
    switch (type) {
      case 'PASSPORT':
        return 'Passport';
      case 'SEAFARERS_RECORD_BOOK':
        return "Seafarer's Record Book (SRB)";
      case 'CONTRACT':
        return 'Contract (PDF)';
      case 'GUARANTEE_LETTER':
        return 'Guarantee Letter (PDF)';
      case 'INVITATION_LETTER':
        return 'Invitation Letter (PDF)';
      case 'VISA_PHOTO':
        return 'Passport-Size Picture';
      default:
        return type.replace(/_/g, ' ');
    }
  };

  const getDocumentStatus = (doc: DocumentStatus) => {
    if (!doc.uploaded) return { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', status: 'Missing' };
    return { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200', status: 'Uploaded' };
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-3">
        <FileText className="w-5 h-5 text-gray-600" />
        <h3 className="text-lg font-semibold text-gray-800">Required Documents</h3>
        {isValid && (
          <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
            Complete
          </span>
        )}
      </div>

      {documents.map((doc) => {
        const status = getDocumentStatus(doc);
        const Icon = status.icon;

        return (
          <div
            key={doc.type}
            className={`p-4 rounded-lg border ${status.bg} ${status.border}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 flex-1">
                <Icon className={`w-5 h-5 ${status.color} mt-0.5 flex-shrink-0`} />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-800">{getDocumentLabel(doc.type)}</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${status.color} ${status.bg}`}>
                      {status.status}
                    </span>
                  </div>
                  {showDetails && doc.uploaded && doc.fileName && (
                    <div className="mt-1 text-sm text-gray-600">
                      <p>File: {doc.fileName}</p>
                      {doc.uploadedAt && (
                        <p className="text-xs text-gray-500">Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
              {allowDownload && doc.uploaded && doc.filePath && (
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewDocument(doc.filePath, doc.fileName)}
                    className="text-blue-600 border-blue-300 hover:bg-blue-50"
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    View
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownloadDocument(doc.filePath, doc.fileName)}
                    className="text-green-600 border-green-300 hover:bg-green-50"
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {!isValid && (missing?.length || unverified?.length) && (
        <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800 font-medium mb-2">Action Required:</p>
          {missing && missing.length > 0 && (
            <p className="text-sm text-yellow-700 mb-2">• Upload: {missing.map(getDocumentLabel).join(', ')}</p>
          )}
          {unverified && unverified.length > 0 && (
            <p className="text-sm text-yellow-700 mb-2">• Verify: {unverified.map(getDocumentLabel).join(', ')}</p>
          )}
          {(seafarerUniqueId || onNavigateToProfile) && (
            <Button
              onClick={() => {
                if (onNavigateToProfile) {
                  onNavigateToProfile();
                } else if (seafarerUniqueId) {
                  window.location.href = `/agency/seafarer/${seafarerUniqueId}#documents`;
                }
              }}
              variant="outline"
              size="sm"
              className="mt-2 bg-yellow-100 hover:bg-yellow-200 text-yellow-800 border-yellow-300"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Go to Seafarer Profile to Upload Documents
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default RequiredDocumentsChecklist;

