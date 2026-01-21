/**
 * Utility functions for visa expiration management
 */

/**
 * Check if visa is expired
 */
export const isVisaExpired = (expiryDate: Date | null): boolean => {
  if (!expiryDate) {
    return false; // No expiry date means it's not expired
  }
  return new Date() > expiryDate;
};

/**
 * Check if visa is expiring soon (within 30 days)
 */
export const isVisaExpiringSoon = (expiryDate: Date | null, daysThreshold: number = 30): boolean => {
  if (!expiryDate) {
    return false;
  }
  const now = new Date();
  const thresholdDate = new Date(now);
  thresholdDate.setDate(thresholdDate.getDate() + daysThreshold);
  return expiryDate <= thresholdDate && !isVisaExpired(expiryDate);
};

/**
 * Get visa expiration status
 */
export const getVisaExpirationStatus = (expiryDate: Date | null): {
  status: 'VALID' | 'EXPIRED' | 'EXPIRING_SOON' | 'NO_EXPIRY';
  daysUntilExpiration?: number;
} => {
  if (!expiryDate) {
    return { status: 'NO_EXPIRY' };
  }

  if (isVisaExpired(expiryDate)) {
    return { status: 'EXPIRED' };
  }

  if (isVisaExpiringSoon(expiryDate)) {
    const now = new Date();
    const daysUntilExpiration = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return { status: 'EXPIRING_SOON', daysUntilExpiration };
  }

  const now = new Date();
  const daysUntilExpiration = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return { status: 'VALID', daysUntilExpiration };
};

