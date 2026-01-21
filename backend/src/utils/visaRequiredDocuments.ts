/**
 * Utility functions for visa application required documents validation
 * Required documents: SRB (Seafarer's Record Book) and Passport
 */

import { DocumentType } from '../generated/prisma/enums';
import prisma from '../config/database';

/**
 * Get the list of required documents for visa applications
 */
export const getRequiredDocumentsForVisa = (): DocumentType[] => {
  return [DocumentType.PASSPORT, DocumentType.SEAFARERS_RECORD_BOOK];
};

/**
 * Validate that all required documents are present and verified
 */
export const validateRequiredDocuments = (documents: Array<{ type: string; verificationStatus?: string }>): {
  isValid: boolean;
  missing: DocumentType[];
  unverified: DocumentType[];
} => {
  const required = getRequiredDocumentsForVisa();
  const documentTypes = documents.map(doc => doc.type as DocumentType);
  
  const missing: DocumentType[] = [];
  const unverified: DocumentType[] = [];

  required.forEach((requiredType) => {
    const doc = documents.find(d => d.type === requiredType);
    if (!doc) {
      missing.push(requiredType);
    } else if (doc.verificationStatus !== 'VERIFIED') {
      unverified.push(requiredType);
    }
  });

  return {
    isValid: missing.length === 0 && unverified.length === 0,
    missing,
    unverified,
  };
};

/**
 * Check document status for a visa application
 */
export const checkDocumentStatus = async (applicationId: string): Promise<{
  documents: Array<{
    type: DocumentType;
    uploaded: boolean;
    verified: boolean;
    documentId?: string;
  }>;
  isValid: boolean;
  missing: DocumentType[];
  unverified: DocumentType[];
}> => {
  const application = await prisma.visaApplication.findUnique({
    where: { id: applicationId },
    include: {
      documents: true,
    },
  });

  if (!application) {
    throw new Error('Visa application not found');
  }

  const required = getRequiredDocumentsForVisa();
  const validation = validateRequiredDocuments(application.documents);

  const documentsStatus = required.map((requiredType) => {
    const doc = application.documents.find(d => d.type === requiredType);
    return {
      type: requiredType,
      uploaded: !!doc,
      verified: doc?.verificationStatus === 'VERIFIED',
      documentId: doc?.id,
    };
  });

  return {
    documents: documentsStatus,
    isValid: validation.isValid,
    missing: validation.missing,
    unverified: validation.unverified,
  };
};

