/**
 * Utility functions for generating appointment slots based on business hours and business days
 */

export const BUSINESS_HOURS = {
  start: 9, // 9 AM
  end: 17, // 5 PM (17:00)
};

export const SLOT_DURATION_MINUTES = 30; // 30-minute appointment slots
export const BUSINESS_DAYS = [1, 2, 3, 4, 5]; // Monday to Friday (0 = Sunday, 1 = Monday, ..., 6 = Saturday)

/**
 * Check if a date is a business day (Monday-Friday)
 */
export const isBusinessDay = (date: Date): boolean => {
  const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  return BUSINESS_DAYS.includes(dayOfWeek);
};

/**
 * Generate time slots for a given date based on business hours
 * Returns array of time strings in HH:mm format
 */
export const generateTimeSlots = (date: Date): string[] => {
  if (!isBusinessDay(date)) {
    return []; // No slots on weekends
  }

  const slots: string[] = [];
  const startHour = BUSINESS_HOURS.start;
  const endHour = BUSINESS_HOURS.end;

  for (let hour = startHour; hour < endHour; hour++) {
    for (let minute = 0; minute < 60; minute += SLOT_DURATION_MINUTES) {
      const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      slots.push(timeString);
    }
  }

  return slots;
};

/**
 * Format date to YYYY-MM-DD string
 */
export const formatDateKey = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

/**
 * Generate date range for a month
 */
export const generateDateRange = (startDate: Date, endDate: Date): Date[] => {
  const dates: Date[] = [];
  const current = new Date(startDate);
  
  while (current <= endDate) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  
  return dates;
};

