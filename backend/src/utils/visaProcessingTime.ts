/**
 * Utility functions for visa application processing time tracking
 * Processing time: 3 calendar days from submission to embassy
 */

import { VisaStatus } from '../generated/prisma/enums';

export const PROCESSING_DAYS = 3;

/**
 * Calculate days since submission
 */
export const calculateProcessingDays = (submittedAt: Date | string | null): number => {
  if (!submittedAt) return 0;
  const submitted = new Date(submittedAt);
  const now = new Date();
  const diffTime = now.getTime() - submitted.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

/**
 * Get remaining days in processing period
 */
export const getDaysRemaining = (submittedAt: Date | string | null, totalDays: number = PROCESSING_DAYS): number => {
  if (!submittedAt) return 0;
  const daysElapsed = calculateProcessingDays(submittedAt);
  const remaining = totalDays - daysElapsed;
  return Math.max(0, remaining);
};

/**
 * Check if 3 days have passed and should advance to review
 */
export const shouldAdvanceToReview = (submittedAt: Date | string | null): boolean => {
  if (!submittedAt) return false;
  const daysElapsed = calculateProcessingDays(submittedAt);
  return daysElapsed >= PROCESSING_DAYS;
};

/**
 * Get processing status information
 */
export const getProcessingStatus = (
  submittedAt: Date | string | null,
  currentStatus: VisaStatus
): {
  isProcessing: boolean;
  daysElapsed: number;
  daysRemaining: number;
  shouldAdvance: boolean;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'N/A';
} => {
  if (
    currentStatus !== VisaStatus.SUBMITTED_TO_EMBASSY &&
    currentStatus !== VisaStatus.UNDER_REVIEW
  ) {
    return {
      isProcessing: false,
      daysElapsed: 0,
      daysRemaining: 0,
      shouldAdvance: false,
      status: 'N/A',
    };
  }

  if (!submittedAt) {
    return {
      isProcessing: false,
      daysElapsed: 0,
      daysRemaining: 0,
      shouldAdvance: false,
      status: 'N/A',
    };
  }

  const daysElapsed = calculateProcessingDays(submittedAt);
  const daysRemaining = getDaysRemaining(submittedAt);
  const shouldAdvance = shouldAdvanceToReview(submittedAt);

  let status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'N/A' = 'PROCESSING';
  if (currentStatus === VisaStatus.SUBMITTED_TO_EMBASSY) {
    if (shouldAdvance) {
      status = 'PENDING'; // Waiting to be advanced
    } else {
      status = 'PROCESSING';
    }
  } else if (currentStatus === VisaStatus.UNDER_REVIEW) {
    status = 'COMPLETED'; // Processing period completed, now under manual review
  }

  return {
    isProcessing: true,
    daysElapsed,
    daysRemaining,
    shouldAdvance,
    status,
  };
};

