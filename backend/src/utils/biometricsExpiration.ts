/**
 * Utility functions for biometrics expiration management
 */

export const BIOMETRICS_VALIDITY_YEARS = 3;

/**
 * Calculate expiration date for biometrics (3 years from collection date)
 */
export const calculateBiometricsExpiration = (collectedAt: Date): Date => {
  const expirationDate = new Date(collectedAt);
  expirationDate.setFullYear(expirationDate.getFullYear() + BIOMETRICS_VALIDITY_YEARS);
  return expirationDate;
};

/**
 * Check if biometrics are expired
 */
export const isBiometricsExpired = (expiresAt: Date): boolean => {
  return new Date() > expiresAt;
};

/**
 * Check if biometrics are expiring soon (within 30 days)
 */
export const isBiometricsExpiringSoon = (expiresAt: Date, daysThreshold: number = 30): boolean => {
  const now = new Date();
  const thresholdDate = new Date(now);
  thresholdDate.setDate(thresholdDate.getDate() + daysThreshold);
  return expiresAt <= thresholdDate && !isBiometricsExpired(expiresAt);
};

/**
 * Get biometrics status
 */
export const getBiometricsStatus = (expiresAt: Date | null): {
  status: 'VALID' | 'EXPIRED' | 'EXPIRING_SOON' | 'MISSING';
  daysUntilExpiration?: number;
} => {
  if (!expiresAt) {
    return { status: 'MISSING' };
  }

  if (isBiometricsExpired(expiresAt)) {
    return { status: 'EXPIRED' };
  }

  if (isBiometricsExpiringSoon(expiresAt)) {
    const now = new Date();
    const daysUntilExpiration = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return { status: 'EXPIRING_SOON', daysUntilExpiration };
  }

  const now = new Date();
  const daysUntilExpiration = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return { status: 'VALID', daysUntilExpiration };
};

