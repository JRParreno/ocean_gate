import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import logger from '../utils/logger';
import { AppointmentStatus, DocumentType, VisaStatus } from '../generated/prisma/enums';
import { validateRequiredDocuments } from '../utils/visaRequiredDocuments';
import { getBiometricsStatus } from '../utils/biometricsExpiration';
import { 
  generateTimeSlots, 
  isBusinessDay, 
  formatDateKey, 
  generateDateRange,
  BUSINESS_HOURS,
  SLOT_DURATION_MINUTES 
} from '../utils/appointmentSlots';

const MAX_APPOINTMENTS_PER_DAY = 10;

export const getAvailableAppointments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { embassyId, startDate, endDate, includeAvailability } = req.query;

    if (!embassyId) {
      res.status(400).json({ error: 'Embassy ID is required' });
      return;
    }

    // Get embassy info
    const embassy = await prisma.embassy.findUnique({
      where: { id: embassyId as string },
      select: {
        id: true,
        name: true,
        country: true,
        address: true,
      },
    });

    if (!embassy) {
      res.status(404).json({ error: 'Embassy not found' });
      return;
    }

    // Determine date range
    const start = startDate ? new Date(startDate as string) : new Date();
    const end = endDate ? new Date(endDate as string) : new Date();
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    // Get all booked appointments for this date range to check availability
    const bookedAppointments = await prisma.appointmentSlot.findMany({
      where: {
        embassyId: embassyId as string,
        scheduledDate: {
          gte: start,
          lte: end,
        },
        status: {
          in: [AppointmentStatus.BOOKED, AppointmentStatus.CONFIRMED, AppointmentStatus.COMPLETED],
        },
      },
      select: {
        scheduledDate: true,
        scheduledTime: true,
      },
    });

    // Group booked appointments by date and time
    const bookedByDate: Record<string, Set<string>> = {};
    for (const appt of bookedAppointments) {
      const dateKey = formatDateKey(appt.scheduledDate);
      if (!bookedByDate[dateKey]) {
        bookedByDate[dateKey] = new Set();
      }
      bookedByDate[dateKey].add(appt.scheduledTime);
    }

    // Generate available slots for each business day in the range
    const availableSlots: Array<{
      id: string; // Virtual ID: date-time combination
      embassyId: string;
      scheduledDate: Date;
      scheduledTime: string;
      duration: number;
      status: AppointmentStatus;
      embassy?: any;
    }> = [];

    const availabilityByDate: Record<string, { total: number; booked: number; available: number; isFull: boolean }> = {};

    const dateRange = generateDateRange(start, end);
    
    for (const date of dateRange) {
      if (!isBusinessDay(date)) {
        continue; // Skip weekends
      }

      const dateKey = formatDateKey(date);
      const bookedTimes = bookedByDate[dateKey] || new Set();
      const bookedCount = bookedTimes.size;
      const timeSlots = generateTimeSlots(date);
      
      // Calculate available slots (max 10 per day)
      const maxAvailable = MAX_APPOINTMENTS_PER_DAY - bookedCount;
      const availableCount = Math.max(0, Math.min(maxAvailable, timeSlots.length - bookedCount));

      // Build availability info
      availabilityByDate[dateKey] = {
        total: timeSlots.length,
        booked: bookedCount,
        available: availableCount,
        isFull: bookedCount >= MAX_APPOINTMENTS_PER_DAY,
      };

      // Generate available slot objects (only if not full)
      if (bookedCount < MAX_APPOINTMENTS_PER_DAY) {
        for (const time of timeSlots) {
          // Skip if this time is already booked
          if (!bookedTimes.has(time)) {
            // Create virtual slot (we'll create actual AppointmentSlot when booked)
            const slotDate = new Date(date);
            availableSlots.push({
              id: `${dateKey}-${time}`, // Virtual ID
              embassyId: embassy.id,
              scheduledDate: slotDate,
              scheduledTime: time,
              duration: SLOT_DURATION_MINUTES,
              status: AppointmentStatus.AVAILABLE,
              embassy,
            });
          }
        }
      }
    }

    res.json({ 
      appointments: availableSlots,
      ...(includeAvailability === 'true' ? { availabilityByDate, maxPerDay: MAX_APPOINTMENTS_PER_DAY } : {}),
    });
  } catch (error) {
    logger.error('Get available appointments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const bookAppointment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== 'MANNING_AGENCY') {
      res.status(403).json({ error: 'Only manning agencies can book appointments' });
      return;
    }

    const { appointmentSlotId, visaApplicationId, scheduledDate, scheduledTime, embassyId } = req.body;

    // Virtual slot ID format: "YYYY-MM-DD-HH:mm" or we can accept date/time directly
    if (!visaApplicationId || !scheduledDate || !scheduledTime || !embassyId) {
      res.status(400).json({ error: 'Visa application ID, scheduled date, scheduled time, and embassy ID are required' });
      return;
    }

    // Parse the scheduled date and time
    const appointmentDate = new Date(scheduledDate);
    const appointmentTime = scheduledTime as string;

    // Validate it's a business day
    if (!isBusinessDay(appointmentDate)) {
      res.status(400).json({ error: 'Appointments are only available on business days (Monday-Friday)' });
      return;
    }

    // Validate time is within business hours
    const [hour, minute] = appointmentTime.split(':').map(Number);
    if (hour < BUSINESS_HOURS.start || hour >= BUSINESS_HOURS.end) {
      res.status(400).json({ error: `Appointments are only available during business hours (${BUSINESS_HOURS.start}:00 - ${BUSINESS_HOURS.end}:00)` });
      return;
    }

    // Check if visa application exists and belongs to agency
    const visaApplication = await prisma.visaApplication.findUnique({
      where: { id: visaApplicationId },
      include: {
        embassy: true,
      },
    });

    if (!visaApplication) {
      res.status(404).json({ error: 'Visa application not found' });
      return;
    }

    if (visaApplication.agencyId !== req.userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    // Verify embassy matches
    if (visaApplication.embassyId !== embassyId) {
      res.status(400).json({ error: 'Embassy ID does not match the visa application' });
      return;
    }

    // Check if this time slot is already booked
    appointmentDate.setHours(0, 0, 0, 0);
    const endOfDay = new Date(appointmentDate);
    endOfDay.setHours(23, 59, 59, 999);

    const existingSlot = await prisma.appointmentSlot.findFirst({
      where: {
        embassyId: embassyId as string,
        scheduledDate: {
          gte: appointmentDate,
          lte: endOfDay,
        },
        scheduledTime: appointmentTime,
        status: {
          in: [AppointmentStatus.BOOKED, AppointmentStatus.CONFIRMED, AppointmentStatus.COMPLETED],
        },
      },
    });

    if (existingSlot) {
      res.status(400).json({ error: 'This time slot is already booked. Please select another time.' });
      return;
    }

    // Check daily appointment limit (10 per day per embassy)
    const bookedCount = await prisma.appointmentSlot.count({
      where: {
        embassyId: embassyId as string,
        scheduledDate: {
          gte: appointmentDate,
          lte: endOfDay,
        },
        status: {
          in: [AppointmentStatus.BOOKED, AppointmentStatus.CONFIRMED, AppointmentStatus.COMPLETED],
        },
      },
    });

    if (bookedCount >= MAX_APPOINTMENTS_PER_DAY) {
      res.status(400).json({ 
        error: `Daily appointment limit reached. Maximum ${MAX_APPOINTMENTS_PER_DAY} appointments per day. Please select another date.` 
      });
      return;
    }

    // Validate that required documents (SRB and Passport) are uploaded and verified before allowing booking
    const seafarerDocuments = await prisma.document.findMany({
      where: {
        userId: visaApplication.seafarerId,
        type: { in: [DocumentType.PASSPORT, DocumentType.SEAFARERS_RECORD_BOOK] },
      },
    });

    const documentValidation = validateRequiredDocuments(seafarerDocuments);
    if (!documentValidation.isValid) {
      const missingNames = documentValidation.missing.map(type => 
        type === DocumentType.PASSPORT ? 'Passport' : 'Seafarer\'s Record Book (SRB)'
      );
      const unverifiedNames = documentValidation.unverified.map(type => 
        type === DocumentType.PASSPORT ? 'Passport' : 'Seafarer\'s Record Book (SRB)'
      );
      
      let errorMsg = 'Required documents must be uploaded and verified before booking an appointment: ';
      if (documentValidation.missing.length > 0) {
        errorMsg += `Missing: ${missingNames.join(', ')}. `;
      }
      if (documentValidation.unverified.length > 0) {
        errorMsg += `Not verified: ${unverifiedNames.join(', ')}. `;
      }
      errorMsg += 'Please upload and verify both Passport and SRB first.';
      
      res.status(400).json({ error: errorMsg });
      return;
    }

    // Validate that visa application is in a state that allows appointment booking
    const allowedStatuses: VisaStatus[] = [VisaStatus.DRAFT, VisaStatus.DOCUMENTS_SUBMITTED];
    if (!allowedStatuses.includes(visaApplication.status)) {
      res.status(400).json({ 
        error: `Cannot book appointment. Application status must be DRAFT or DOCUMENTS_SUBMITTED. Current status: ${visaApplication.status}` 
      });
      return;
    }

    // Create new appointment slot (virtual slots are created on booking)
    const appointmentDateTime = new Date(scheduledDate);
    const [slotHour, slotMin] = appointmentTime.split(':').map(Number);
    appointmentDateTime.setHours(slotHour, slotMin, 0, 0);

    const updatedSlot = await prisma.appointmentSlot.create({
      data: {
        embassyId: embassyId as string,
        visaApplicationId,
        scheduledDate: appointmentDateTime,
        scheduledTime: appointmentTime,
        duration: SLOT_DURATION_MINUTES,
        status: AppointmentStatus.BOOKED,
      },
      include: {
        visaApplication: {
          include: {
            seafarer: {
              select: {
                id: true,
                firstName: true,
                middleName: true,
                lastName: true,
                uniqueId: true,
              },
            },
          },
        },
        embassy: {
          select: {
            id: true,
            name: true,
            country: true,
            address: true,
            phone: true,
          },
        },
      },
    });

    // Update visa application - set status to BIOMETRICS_PENDING when appointment is booked
    await prisma.visaApplication.update({
      where: { id: visaApplicationId },
      data: {
        appointmentSlotId,
        appointmentScheduled: true,
        status: VisaStatus.BIOMETRICS_PENDING,
      },
    });

    res.json({
      message: 'Appointment booked successfully',
      appointment: updatedSlot,
    });
  } catch (error) {
    logger.error('Book appointment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const cancelAppointment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const appointmentSlot = await prisma.appointmentSlot.findUnique({
      where: { id },
      include: {
        visaApplication: true,
      },
    });

    if (!appointmentSlot) {
      res.status(404).json({ error: 'Appointment not found' });
      return;
    }

    // Check permissions
    if (req.userRole === 'MANNING_AGENCY') {
      if (!appointmentSlot.visaApplication || appointmentSlot.visaApplication.agencyId !== req.userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }
    } else if (req.userRole === 'EMBASSY') {
      if (appointmentSlot.embassyId !== req.userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }
    } else if (req.userRole !== 'ADMIN') {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    // Update appointment slot
    const updatedSlot = await prisma.appointmentSlot.update({
      where: { id },
      data: {
        status: AppointmentStatus.CANCELLED,
        visaApplicationId: null,
      },
    });

    // Update visa application if exists
    if (appointmentSlot.visaApplicationId) {
      await prisma.visaApplication.update({
        where: { id: appointmentSlot.visaApplicationId },
        data: {
          appointmentSlotId: null,
          appointmentScheduled: false,
        },
      });
    }

    res.json({
      message: 'Appointment cancelled successfully',
      appointment: updatedSlot,
    });
  } catch (error) {
    logger.error('Cancel appointment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAppointmentById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const appointment = await prisma.appointmentSlot.findUnique({
      where: { id },
      include: {
        embassy: {
          select: {
            id: true,
            name: true,
            country: true,
            address: true,
            phone: true,
          },
        },
        visaApplication: {
          select: {
            id: true,
            agencyId: true,
          },
          include: {
            seafarer: {
              select: {
                id: true,
                firstName: true,
                middleName: true,
                lastName: true,
                uniqueId: true,
                email: true,
              },
            },
            agency: {
              select: {
                id: true,
                companyName: true,
                agencyCode: true,
              },
            },
          },
        },
      },
    });

    if (!appointment) {
      res.status(404).json({ error: 'Appointment not found' });
      return;
    }

    // Check permissions
    if (req.userRole === 'MANNING_AGENCY') {
      if (!appointment.visaApplication || appointment.visaApplication.agencyId !== req.userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }
    } else if (req.userRole === 'EMBASSY') {
      if (appointment.embassyId !== req.userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }
    }

    res.json({ appointment });
  } catch (error) {
    logger.error('Get appointment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createAppointmentSlot = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== 'EMBASSY') {
      res.status(403).json({ error: 'Only embassies can create appointment slots' });
      return;
    }

    const { scheduledDate, scheduledTime, duration = 30, notes } = req.body;

    if (!scheduledDate || !scheduledTime) {
      res.status(400).json({ error: 'Scheduled date and time are required' });
      return;
    }

    const appointmentSlot = await prisma.appointmentSlot.create({
      data: {
        embassyId: req.userId!,
        scheduledDate: new Date(scheduledDate),
        scheduledTime,
        duration,
        notes,
        status: AppointmentStatus.AVAILABLE,
      },
      include: {
        embassy: {
          select: {
            id: true,
            name: true,
            country: true,
          },
        },
      },
    });

    res.status(201).json({
      message: 'Appointment slot created successfully',
      appointment: appointmentSlot,
    });
  } catch (error) {
    logger.error('Create appointment slot error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getEmbassyAppointments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== 'EMBASSY') {
      res.status(403).json({ error: 'Only embassies can access this endpoint' });
      return;
    }

    const { date, status } = req.query;
    const where: any = {
      embassyId: req.userId,
    };

    if (date && typeof date === 'string') {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      where.scheduledDate = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    if (status && typeof status === 'string') {
      where.status = status as AppointmentStatus;
    } else {
      // Default: show only booked/confirmed/completed/cancelled/no-show appointments
      // (Available slots are virtual and generated on-the-fly, not stored in DB)
      where.status = {
        in: [AppointmentStatus.BOOKED, AppointmentStatus.CONFIRMED, AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW],
      };
    }

    const appointments = await prisma.appointmentSlot.findMany({
      where,
      include: {
        visaApplication: {
          select: {
            id: true,
            referenceNumber: true,
            country: true,
            visaType: true,
            status: true,
            seafarer: {
              select: {
                id: true,
                firstName: true,
                middleName: true,
                lastName: true,
                uniqueId: true,
                email: true,
              },
            },
            agency: {
              select: {
                id: true,
                companyName: true,
                agencyCode: true,
              },
            },
          },
        },
      },
      orderBy: [
        { scheduledDate: 'asc' },
        { scheduledTime: 'asc' },
      ],
    });

    res.json({ appointments });
  } catch (error) {
    logger.error('Get embassy appointments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateAppointmentStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== 'EMBASSY') {
      res.status(403).json({ error: 'Only embassies can update appointment status' });
      return;
    }

    const { id } = req.params;
    const { status, notes } = req.body;

    const appointmentSlot = await prisma.appointmentSlot.findUnique({
      where: { id },
    });

    if (!appointmentSlot) {
      res.status(404).json({ error: 'Appointment not found' });
      return;
    }

    if (appointmentSlot.embassyId !== req.userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const updateData: any = { status };
    if (req.body.notes !== undefined) {
      updateData.notes = req.body.notes;
    }
    
    const updatedSlot = await prisma.appointmentSlot.update({
      where: { id },
      data: updateData,
      include: {
        visaApplication: {
          include: {
            seafarer: {
              select: {
                id: true,
                firstName: true,
                middleName: true,
                lastName: true,
                uniqueId: true,
              },
            },
          },
        },
        embassy: {
          select: {
            id: true,
            name: true,
            country: true,
          },
        },
      },
    });

    // If appointment is marked as COMPLETED, update visa application biometrics status
    if (status === AppointmentStatus.COMPLETED && appointmentSlot.visaApplicationId) {
      // Check if biometrics exist for the seafarer
      const visaApp = await prisma.visaApplication.findUnique({
        where: { id: appointmentSlot.visaApplicationId },
        include: { seafarer: true },
      });

      if (visaApp) {
        const biometrics = await prisma.biometrics.findUnique({
          where: { seafarerId: visaApp.seafarerId },
        });

        // Update visa application to mark biometrics as collected
        await prisma.visaApplication.update({
          where: { id: appointmentSlot.visaApplicationId },
          data: {
            biometricsCollected: true,
            biometricsId: biometrics?.id || null,
            status: VisaStatus.BIOMETRICS_COLLECTED,
          },
        });

        logger.info(`Marked biometrics as collected for visa application ${appointmentSlot.visaApplicationId} after appointment completion`);
      }
    }

    res.json({
      message: 'Appointment status updated successfully',
      appointment: updatedSlot,
    });
  } catch (error) {
    logger.error('Update appointment status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

