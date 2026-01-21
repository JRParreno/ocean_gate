import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import logger from '../utils/logger';
import bcrypt from 'bcryptjs';
import { VerificationStatus, EmploymentStatus } from '../generated/prisma/enums';

export const getDashboardStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [
      totalSeafarers,
      totalAgencies,
      totalAdmins,
      pendingValidations,
      verifiedSeafarers,
      verifiedAgencies,
      recentRegistrations,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.manningAgency.count(),
      prisma.admin.count(),
      prisma.employmentConfirmation.count({
        where: { status: 'PENDING_CONFIRMATION' },
      }),
      prisma.user.count({ where: { emailVerified: true } }),
      prisma.manningAgency.count({ where: { emailVerified: true } }),
      prisma.user.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          firstName: true,
          middleName: true,
          lastName: true,
          uniqueId: true,
          createdAt: true,
          emailVerified: true,
        },
      }),
    ]);

    res.json({
      stats: {
        totalSeafarers,
        totalAgencies,
        totalAdmins,
        pendingValidations,
        verifiedSeafarers,
        verifiedAgencies,
      },
      recentRegistrations,
    });
  } catch (error) {
    logger.error('Get dashboard stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAllUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = search
      ? {
          OR: [
            { email: { contains: search as string, mode: 'insensitive' as const } },
            { name: { contains: search as string, mode: 'insensitive' as const } },
            { uniqueId: { contains: search as string, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          firstName: true,
          middleName: true,
          lastName: true,
          uniqueId: true,
          emailVerified: true,
          employmentStatus: true,
          createdAt: true,
          currentEmployer: {
            select: {
              companyName: true,
              agencyCode: true,
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    logger.error('Get all users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAllAgencies = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = search
      ? {
          OR: [
            { email: { contains: search as string, mode: 'insensitive' as const } },
            { companyName: { contains: search as string, mode: 'insensitive' as const } },
            { agencyCode: { contains: search as string, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [agencies, total] = await Promise.all([
      prisma.manningAgency.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          companyName: true,
          agencyCode: true,
          emailVerified: true,
          createdAt: true,
          _count: {
            select: {
              employedSeafarers: true,
            },
          },
        },
      }),
      prisma.manningAgency.count({ where }),
    ]);

    res.json({
      agencies,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    logger.error('Get all agencies error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ==================== VISA APPLICATION MANAGEMENT ====================

export const getAllVisaApplications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20, search, status, country, includeDeleted } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {};

    // Filter out deleted applications by default
    if (includeDeleted !== 'true') {
      where.deletedAt = null;
    }

    if (search) {
      where.OR = [
        { referenceNumber: { contains: search as string, mode: 'insensitive' as const } },
        { country: { contains: search as string, mode: 'insensitive' as const } },
        { seafarer: { firstName: { contains: search as string, mode: 'insensitive' as const } } },
        { seafarer: { lastName: { contains: search as string, mode: 'insensitive' as const } } },
        { seafarer: { uniqueId: { contains: search as string, mode: 'insensitive' as const } } },
        { agency: { companyName: { contains: search as string, mode: 'insensitive' as const } } },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (country) {
      where.country = country;
    }

    const [applications, total] = await Promise.all([
      prisma.visaApplication.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          seafarer: {
            select: {
              id: true,
              firstName: true,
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
          embassy: {
            select: {
              id: true,
              name: true,
              country: true,
            },
          },
        },
      }),
      prisma.visaApplication.count({ where }),
    ]);

    res.json({
      applications,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    logger.error('Get all visa applications error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getVisaApplicationById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const application = await prisma.visaApplication.findUnique({
      where: { id },
      include: {
        seafarer: {
          select: {
            id: true,
            firstName: true,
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
        embassy: {
          select: {
            id: true,
            name: true,
            country: true,
            address: true,
            phone: true,
          },
        },
        documents: true,
        biometrics: true,
        appointmentSlot: true,
      },
    });

    if (!application) {
      res.status(404).json({ error: 'Visa application not found' });
      return;
    }

    res.json({ application });
  } catch (error) {
    logger.error('Get visa application by ID error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteVisaApplication = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const application = await prisma.visaApplication.findUnique({
      where: { id },
      include: {
        seafarer: {
          select: {
            firstName: true,
            middleName: true,
            lastName: true,
            uniqueId: true,
          },
        },
        agency: {
          select: {
            companyName: true,
          },
        },
      },
    });

    if (!application) {
      res.status(404).json({ error: 'Visa application not found' });
      return;
    }

    if (application.deletedAt) {
      res.status(400).json({ error: 'Visa application is already deleted' });
      return;
    }

    // Soft delete: set deletedAt timestamp
    const deletedApplication = await prisma.visaApplication.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });

    const seafarerName = [application.seafarer?.firstName, application.seafarer?.middleName, application.seafarer?.lastName].filter(Boolean).join(' ') || application.seafarer?.firstName || application.seafarer?.uniqueId || 'N/A';
    await createAuditLog(
      req.userId!,
      'VISA_APPLICATION_DELETED',
      `Temporarily deleted visa application: ${application.referenceNumber || application.id} (${application.country} - ${application.visaType}) for seafarer ${seafarerName}`,
      application.seafarerId,
      application.agencyId,
      application.embassyId || undefined
    );

    res.json({ 
      message: 'Visa application deleted temporarily (soft delete)',
      application: deletedApplication,
    });
  } catch (error) {
    logger.error('Delete visa application error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const restoreVisaApplication = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const application = await prisma.visaApplication.findUnique({
      where: { id },
    });

    if (!application) {
      res.status(404).json({ error: 'Visa application not found' });
      return;
    }

    if (!application.deletedAt) {
      res.status(400).json({ error: 'Visa application is not deleted' });
      return;
    }

    // Restore: clear deletedAt timestamp
    const restoredApplication = await prisma.visaApplication.update({
      where: { id },
      data: {
        deletedAt: null,
      },
    });

    await createAuditLog(
      req.userId!,
      'VISA_APPLICATION_RESTORED',
      `Restored visa application: ${application.referenceNumber || application.id} (${application.country} - ${application.visaType})`,
      application.seafarerId,
      application.agencyId,
      application.embassyId || undefined
    );

    res.json({ 
      message: 'Visa application restored successfully',
      application: restoredApplication,
    });
  } catch (error) {
    logger.error('Restore visa application error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const permanentlyDeleteVisaApplication = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const application = await prisma.visaApplication.findUnique({
      where: { id },
      include: {
        seafarer: {
          select: {
            firstName: true,
            middleName: true,
            lastName: true,
            uniqueId: true,
          },
        },
        agency: {
          select: {
            companyName: true,
          },
        },
      },
    });

    if (!application) {
      res.status(404).json({ error: 'Visa application not found' });
      return;
    }

    // Store biometricsId before deletion if it exists
    const biometricsId = application.biometricsId;
    let biometricsDeleted = false;

    // Permanently delete the application (for testing purposes only)
    await prisma.visaApplication.delete({
      where: { id },
    });

    // If the visa had associated biometrics, check if any other visa applications use it
    if (biometricsId) {
      // Check if there are any other (non-deleted) visa applications using this biometrics
      const otherVisasUsingBiometrics = await prisma.visaApplication.findFirst({
        where: {
          biometricsId: biometricsId,
          deletedAt: null, // Only check non-deleted visas
        },
      });

      // If no other visa applications use this biometrics, delete the biometrics record
      if (!otherVisasUsingBiometrics) {
        await prisma.biometrics.delete({
          where: { id: biometricsId },
        });
        biometricsDeleted = true;
        logger.info(`Deleted biometrics ${biometricsId} after permanent deletion of visa application ${id}`);
      }
    }

    const seafarerName = [application.seafarer?.firstName, application.seafarer?.middleName, application.seafarer?.lastName].filter(Boolean).join(' ') || application.seafarer?.firstName || application.seafarer?.uniqueId || 'N/A';
    await createAuditLog(
      req.userId!,
      'VISA_APPLICATION_PERMANENTLY_DELETED',
      `Permanently deleted visa application (FOR TESTING): ${application.referenceNumber || application.id} (${application.country} - ${application.visaType}) for seafarer ${seafarerName}${biometricsDeleted ? '. Associated biometrics also deleted.' : ''}`,
      application.seafarerId,
      application.agencyId,
      application.embassyId || undefined
    );

    res.json({ 
      message: 'Visa application permanently deleted (for testing purposes only)',
    });
  } catch (error) {
    logger.error('Permanently delete visa application error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAuditLogs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 50, actionType } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = actionType ? { actionType: actionType as string } : {};

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { email: true, firstName: true, middleName: true, lastName: true, uniqueId: true },
          },
          agency: {
            select: { email: true, companyName: true, agencyCode: true },
          },
          admin: {
            select: { email: true, name: true },
          },
        },
      }),
      prisma.auditLog.count({ where }),
    ]);

    res.json({
      logs,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    logger.error('Get audit logs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Helper function to create audit log
const createAuditLog = async (
  adminId: string,
  actionType: string,
  details: string,
  userId?: string,
  agencyId?: string,
  embassyId?: string
): Promise<void> => {
  try {
    await prisma.auditLog.create({
      data: {
        adminId,
        actionType,
        details,
        userId,
        agencyId,
        embassyId,
        ipAddress: undefined, // Can be extracted from request if needed
        userAgent: undefined, // Can be extracted from request if needed
      },
    });
  } catch (error) {
    logger.error('Error creating audit log:', error);
  }
};

// ==================== USER MANAGEMENT ====================

export const getUserById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        documents: {
          orderBy: { uploadedAt: 'desc' },
        },
        currentEmployer: {
          select: {
            id: true,
            companyName: true,
            agencyCode: true,
            email: true,
          },
        },
        employmentConfirmations: {
          include: {
            agency: {
              select: {
                companyName: true,
                agencyCode: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({ user });
  } catch (error) {
    logger.error('Get user by ID error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, email, emailVerified, employmentStatus, currentEmployerId, birthday, address } = req.body;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Check if email is being changed and if it's already taken
    if (email && email !== user.email) {
      const emailExists = await prisma.user.findUnique({ where: { email } });
      if (emailExists) {
        res.status(400).json({ error: 'Email already exists' });
        return;
      }
    }

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (emailVerified !== undefined) updateData.emailVerified = emailVerified;
    if (employmentStatus !== undefined) updateData.employmentStatus = employmentStatus;
    if (currentEmployerId !== undefined) updateData.currentEmployerId = currentEmployerId;
    if (birthday !== undefined) updateData.birthday = birthday ? new Date(birthday) : null;
    if (address !== undefined) updateData.address = address;

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      include: {
        currentEmployer: {
          select: {
            companyName: true,
            agencyCode: true,
          },
        },
      },
    });

    await createAuditLog(
      req.userId!,
      'USER_UPDATED',
      `Updated user ${updatedUser.email} (${updatedUser.uniqueId})`,
      id
    );

    res.json({ message: 'User updated successfully', user: updatedUser });
  } catch (error) {
    logger.error('Update user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    await prisma.user.delete({ where: { id } });

    await createAuditLog(
      req.userId!,
      'USER_DELETED',
      `Deleted user ${user.email} (${user.uniqueId})`,
      id
    );

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    logger.error('Delete user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const verifyUserEmail = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        emailVerified: true,
        emailVerificationToken: null,
      },
    });

    await createAuditLog(
      req.userId!,
      'USER_EMAIL_VERIFIED',
      `Manually verified email for user ${updatedUser.email} (${updatedUser.uniqueId})`,
      id
    );

    res.json({ message: 'User email verified successfully', user: updatedUser });
  } catch (error) {
    logger.error('Verify user email error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ==================== AGENCY MANAGEMENT ====================

export const getAgencyById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const agency = await prisma.manningAgency.findUnique({
      where: { id },
      include: {
        documents: {
          orderBy: { uploadedAt: 'desc' },
        },
        employedSeafarers: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            uniqueId: true,
            employmentStatus: true,
          },
        },
        employmentConfirmations: {
          include: {
            seafarer: {
              select: {
                email: true,
                firstName: true,
                lastName: true,
                uniqueId: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            employedSeafarers: true,
            documents: true,
            employmentConfirmations: true,
          },
        },
      },
    });

    if (!agency) {
      res.status(404).json({ error: 'Agency not found' });
      return;
    }

    res.json({ agency });
  } catch (error) {
    logger.error('Get agency by ID error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateAgency = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { email, companyName, agencyCode, emailVerified } = req.body;

    const agency = await prisma.manningAgency.findUnique({ where: { id } });
    if (!agency) {
      res.status(404).json({ error: 'Agency not found' });
      return;
    }

    // Check if email is being changed and if it's already taken
    if (email && email !== agency.email) {
      const emailExists = await prisma.manningAgency.findUnique({ where: { email } });
      if (emailExists) {
        res.status(400).json({ error: 'Email already exists' });
        return;
      }
    }

    // Check if agency code is being changed and if it's already taken
    if (agencyCode && agencyCode !== agency.agencyCode) {
      const codeExists = await prisma.manningAgency.findUnique({ where: { agencyCode } });
      if (codeExists) {
        res.status(400).json({ error: 'Agency code already exists' });
        return;
      }
    }

    const updateData: any = {};
    if (email !== undefined) updateData.email = email;
    if (companyName !== undefined) updateData.companyName = companyName;
    if (agencyCode !== undefined) updateData.agencyCode = agencyCode;
    if (emailVerified !== undefined) updateData.emailVerified = emailVerified;

    const updatedAgency = await prisma.manningAgency.update({
      where: { id },
      data: updateData,
    });

    await createAuditLog(
      req.userId!,
      'AGENCY_UPDATED',
      `Updated agency ${updatedAgency.email} (${updatedAgency.agencyCode})`,
      undefined,
      id,
      undefined
    );

    res.json({ message: 'Agency updated successfully', agency: updatedAgency });
  } catch (error) {
    logger.error('Update agency error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteAgency = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const agency = await prisma.manningAgency.findUnique({ where: { id } });
    if (!agency) {
      res.status(404).json({ error: 'Agency not found' });
      return;
    }

    await prisma.manningAgency.delete({ where: { id } });

    await createAuditLog(
      req.userId!,
      'AGENCY_DELETED',
      `Deleted agency ${agency.email} (${agency.agencyCode})`,
      undefined,
      id,
      undefined
    );

    res.json({ message: 'Agency deleted successfully' });
  } catch (error) {
    logger.error('Delete agency error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const verifyAgencyEmail = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const agency = await prisma.manningAgency.findUnique({ where: { id } });
    if (!agency) {
      res.status(404).json({ error: 'Agency not found' });
      return;
    }

    const updatedAgency = await prisma.manningAgency.update({
      where: { id },
      data: {
        emailVerified: true,
        emailVerificationToken: null,
      },
    });

    await createAuditLog(
      req.userId!,
      'AGENCY_EMAIL_VERIFIED',
      `Manually verified email for agency ${updatedAgency.email} (${updatedAgency.agencyCode})`,
      undefined,
      id,
      undefined
    );

    res.json({ message: 'Agency email verified successfully', agency: updatedAgency });
  } catch (error) {
    logger.error('Verify agency email error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ==================== EMBASSY MANAGEMENT ====================

export const getAllEmbassies = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = search
      ? {
          OR: [
            { email: { contains: search as string, mode: 'insensitive' as const } },
            { name: { contains: search as string, mode: 'insensitive' as const } },
            { country: { contains: search as string, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [embassies, total] = await Promise.all([
      prisma.embassy.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          name: true,
          country: true,
          address: true,
          phone: true,
          emailVerified: true,
          supportedCountries: true,
          supportedVisaTypes: true,
          createdAt: true,
          _count: {
            select: {
              visaApplications: true,
            },
          },
        },
      }),
      prisma.embassy.count({ where }),
    ]);

    res.json({
      embassies,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    logger.error('Get all embassies error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getEmbassyById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const embassy = await prisma.embassy.findUnique({
      where: { id },
      include: {
        visaApplications: {
          include: {
            seafarer: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                uniqueId: true,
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
          orderBy: { createdAt: 'desc' },
        },
        appointmentSlots: {
          orderBy: { scheduledDate: 'desc' },
        },
        _count: {
          select: {
            visaApplications: true,
            appointmentSlots: true,
          },
        },
      },
    });

    if (!embassy) {
      res.status(404).json({ error: 'Embassy not found' });
      return;
    }

    res.json({ embassy });
  } catch (error) {
    logger.error('Get embassy by ID error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateEmbassy = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { email, name, country, address, phone, emailVerified, supportedCountries, supportedVisaTypes } = req.body;

    const embassy = await prisma.embassy.findUnique({ where: { id } });
    if (!embassy) {
      res.status(404).json({ error: 'Embassy not found' });
      return;
    }

    // Check if email is being changed and if it's already taken
    if (email && email !== embassy.email) {
      const emailExists = await prisma.embassy.findUnique({ where: { email } });
      if (emailExists) {
        res.status(400).json({ error: 'Email already exists' });
        return;
      }
      // Also check other tables
      const userExists = await prisma.user.findUnique({ where: { email } });
      const agencyExists = await prisma.manningAgency.findUnique({ where: { email } });
      const adminExists = await prisma.admin.findUnique({ where: { email } });
      if (userExists || agencyExists || adminExists) {
        res.status(400).json({ error: 'Email already registered' });
        return;
      }
    }

    const updateData: any = {};
    if (email !== undefined) updateData.email = email;
    if (name !== undefined) updateData.name = name;
    if (country !== undefined) updateData.country = country;
    if (address !== undefined) updateData.address = address;
    if (phone !== undefined) updateData.phone = phone;
    if (emailVerified !== undefined) updateData.emailVerified = emailVerified;
    if (supportedCountries !== undefined) updateData.supportedCountries = supportedCountries;
    if (supportedVisaTypes !== undefined) updateData.supportedVisaTypes = supportedVisaTypes;

    const updatedEmbassy = await prisma.embassy.update({
      where: { id },
      data: updateData,
    });

    await createAuditLog(
      req.userId!,
      'EMBASSY_UPDATED',
      `Updated embassy ${updatedEmbassy.email} (${updatedEmbassy.name})`,
      undefined,
      undefined,
      id
    );

    res.json({ message: 'Embassy updated successfully', embassy: updatedEmbassy });
  } catch (error) {
    logger.error('Update embassy error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteEmbassy = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const embassy = await prisma.embassy.findUnique({ where: { id } });
    if (!embassy) {
      res.status(404).json({ error: 'Embassy not found' });
      return;
    }

    await prisma.embassy.delete({ where: { id } });

    await createAuditLog(
      req.userId!,
      'EMBASSY_DELETED',
      `Deleted embassy ${embassy.email} (${embassy.name})`,
      undefined,
      undefined,
      id
    );

    res.json({ message: 'Embassy deleted successfully' });
  } catch (error) {
    logger.error('Delete embassy error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const verifyEmbassyEmail = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const embassy = await prisma.embassy.findUnique({ where: { id } });
    if (!embassy) {
      res.status(404).json({ error: 'Embassy not found' });
      return;
    }

    const updatedEmbassy = await prisma.embassy.update({
      where: { id },
      data: { emailVerified: true },
    });

    await createAuditLog(
      req.userId!,
      'EMBASSY_EMAIL_VERIFIED',
      `Verified email for embassy ${updatedEmbassy.email}`,
      undefined,
      undefined,
      id
    );

    res.json({ message: 'Embassy email verified successfully', embassy: updatedEmbassy });
  } catch (error) {
    logger.error('Verify embassy email error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ==================== DOCUMENT MANAGEMENT ====================

export const getAllDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20, search, type, verificationStatus, userId, agencyId } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {};

    if (search) {
      where.OR = [
        { fileName: { contains: search as string, mode: 'insensitive' as const } },
      ];
    }

    if (type) {
      where.type = type;
    }

    if (verificationStatus) {
      where.verificationStatus = verificationStatus;
    }

    if (userId) {
      where.userId = userId;
    }

    if (agencyId) {
      where.agencyId = agencyId;
    }

    const [documents, total] = await Promise.all([
      prisma.document.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { uploadedAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              uniqueId: true,
            },
          },
          agency: {
            select: {
              id: true,
              email: true,
              companyName: true,
              agencyCode: true,
            },
          },
        },
      }),
      prisma.document.count({ where }),
    ]);

    res.json({
      documents,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    logger.error('Get all documents error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getDocumentById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const document = await prisma.document.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            uniqueId: true,
          },
        },
        agency: {
          select: {
            id: true,
            email: true,
            companyName: true,
            agencyCode: true,
          },
        },
      },
    });

    if (!document) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    res.json({ document });
  } catch (error) {
    logger.error('Get document by ID error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const verifyDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    if (!status || !['VERIFIED', 'REJECTED'].includes(status)) {
      res.status(400).json({ error: 'Invalid status. Must be VERIFIED or REJECTED' });
      return;
    }

    const document = await prisma.document.findUnique({ where: { id } });
    if (!document) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    const updatedDocument = await prisma.document.update({
      where: { id },
      data: {
        verificationStatus: status as VerificationStatus,
        verifiedAt: new Date(),
        verifiedBy: req.userId!,
      },
    });

    await createAuditLog(
      req.userId!,
      'DOCUMENT_VERIFIED',
      `Document ${status.toLowerCase()}: ${document.fileName} (${document.type})${notes ? ` - ${notes}` : ''}`,
      document.userId || undefined,
      document.agencyId || undefined
    );

    res.json({
      message: `Document ${status.toLowerCase()} successfully`,
      document: updatedDocument,
    });
  } catch (error) {
    logger.error('Verify document error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const document = await prisma.document.findUnique({ where: { id } });
    if (!document) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    await prisma.document.delete({ where: { id } });

    await createAuditLog(
      req.userId!,
      'DOCUMENT_DELETED',
      `Deleted document: ${document.fileName} (${document.type})`,
      document.userId || undefined,
      document.agencyId || undefined
    );

    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    logger.error('Delete document error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ==================== ADMIN MANAGEMENT ====================

export const getAllAdmins = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = search
      ? {
          OR: [
            { email: { contains: search as string, mode: 'insensitive' as const } },
            { name: { contains: search as string, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [admins, total] = await Promise.all([
      prisma.admin.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isSuperAdmin: true,
          createdAt: true,
          _count: {
            select: {
              auditLogs: true,
              reports: true,
            },
          },
        },
      }),
      prisma.admin.count({ where }),
    ]);

    res.json({
      admins,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    logger.error('Get all admins error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAdminById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const admin = await prisma.admin.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isSuperAdmin: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            auditLogs: true,
            reports: true,
          },
        },
      },
    });

    if (!admin) {
      res.status(404).json({ error: 'Admin not found' });
      return;
    }

    res.json({ admin });
  } catch (error) {
    logger.error('Get admin by ID error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password, name, isSuperAdmin } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    // Check if admin already exists
    const existingAdmin = await prisma.admin.findUnique({ where: { email } });
    if (existingAdmin) {
      res.status(400).json({ error: 'Admin with this email already exists' });
      return;
    }

    // Validate password requirements
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      res.status(400).json({
        error: 'Password must be at least 8 characters with uppercase, lowercase, number, and special character',
      });
      return;
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create admin
    const admin = await prisma.admin.create({
      data: {
        email,
        passwordHash,
        name: name || 'Admin',
        isSuperAdmin: isSuperAdmin === true || isSuperAdmin === 'true',
      },
    });

    await createAuditLog(
      req.userId!,
      'ADMIN_CREATED',
      `Created admin account: ${admin.email}${admin.isSuperAdmin ? ' (Super Admin)' : ''}`
    );

    res.status(201).json({
      message: 'Admin created successfully',
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        isSuperAdmin: admin.isSuperAdmin,
        createdAt: admin.createdAt,
      },
    });
  } catch (error) {
    logger.error('Create admin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { email, name, isSuperAdmin } = req.body;

    // Check if trying to update self
    if (id === req.userId) {
      res.status(400).json({ error: 'Cannot update your own account via this endpoint' });
      return;
    }

    const admin = await prisma.admin.findUnique({ where: { id } });
    if (!admin) {
      res.status(404).json({ error: 'Admin not found' });
      return;
    }

    // Check if current user is super admin (required to update other admins)
    const currentAdmin = await prisma.admin.findUnique({ where: { id: req.userId } });
    if (!currentAdmin?.isSuperAdmin) {
      res.status(403).json({ error: 'Only super admins can update other admins' });
      return;
    }

    // Check if email is being changed and if it's already taken
    if (email && email !== admin.email) {
      const emailExists = await prisma.admin.findUnique({ where: { email } });
      if (emailExists) {
        res.status(400).json({ error: 'Email already exists' });
        return;
      }
    }

    const updateData: any = {};
    if (email !== undefined) updateData.email = email;
    if (name !== undefined) updateData.name = name;
    if (isSuperAdmin !== undefined) updateData.isSuperAdmin = isSuperAdmin;

    const updatedAdmin = await prisma.admin.update({
      where: { id },
      data: updateData,
    });

    await createAuditLog(
      req.userId!,
      'ADMIN_UPDATED',
      `Updated admin account: ${updatedAdmin.email}`
    );

    res.json({
      message: 'Admin updated successfully',
      admin: {
        id: updatedAdmin.id,
        email: updatedAdmin.email,
        name: updatedAdmin.name,
        isSuperAdmin: updatedAdmin.isSuperAdmin,
      },
    });
  } catch (error) {
    logger.error('Update admin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Prevent deleting self
    if (id === req.userId) {
      res.status(400).json({ error: 'Cannot delete your own account' });
      return;
    }

    const admin = await prisma.admin.findUnique({ where: { id } });
    if (!admin) {
      res.status(404).json({ error: 'Admin not found' });
      return;
    }

    // Check if current user is super admin
    const currentAdmin = await prisma.admin.findUnique({ where: { id: req.userId } });
    if (!currentAdmin?.isSuperAdmin) {
      res.status(403).json({ error: 'Only super admins can delete other admins' });
      return;
    }

    await prisma.admin.delete({ where: { id } });

    await createAuditLog(
      req.userId!,
      'ADMIN_DELETED',
      `Deleted admin account: ${admin.email}`
    );

    res.json({ message: 'Admin deleted successfully' });
  } catch (error) {
    logger.error('Delete admin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ==================== EMPLOYMENT MANAGEMENT ====================

export const getAllEmploymentConfirmations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20, status, seafarerId, agencyId } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (seafarerId) {
      where.seafarerId = seafarerId;
    }

    if (agencyId) {
      where.agencyId = agencyId;
    }

    const [confirmations, total] = await Promise.all([
      prisma.employmentConfirmation.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          seafarer: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              uniqueId: true,
              employmentStatus: true,
            },
          },
          agency: {
            select: {
              id: true,
              email: true,
              companyName: true,
              agencyCode: true,
            },
          },
        },
      }),
      prisma.employmentConfirmation.count({ where }),
    ]);

    res.json({
      confirmations,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    logger.error('Get all employment confirmations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateEmploymentStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    if (!status || !['UNEMPLOYED', 'EMPLOYED', 'PENDING_CONFIRMATION'].includes(status)) {
      res.status(400).json({ error: 'Invalid employment status' });
      return;
    }

    const confirmation = await prisma.employmentConfirmation.findUnique({
      where: { id },
      include: {
        seafarer: true,
        agency: true,
      },
    });

    if (!confirmation) {
      res.status(404).json({ error: 'Employment confirmation not found' });
      return;
    }

    // Update confirmation status
    const updatedConfirmation = await prisma.employmentConfirmation.update({
      where: { id },
      data: {
        status: status as EmploymentStatus,
        notes: notes || confirmation.notes,
      },
    });

    // Update seafarer employment status if needed
    if (status === 'EMPLOYED') {
      await prisma.user.update({
        where: { id: confirmation.seafarerId },
        data: {
          employmentStatus: 'EMPLOYED',
          currentEmployerId: confirmation.agencyId,
        },
      });
    } else if (status === 'UNEMPLOYED') {
      await prisma.user.update({
        where: { id: confirmation.seafarerId },
        data: {
          employmentStatus: 'UNEMPLOYED',
          currentEmployerId: null,
        },
      });
    }

    await createAuditLog(
      req.userId!,
      'EMPLOYMENT_STATUS_UPDATED',
      `Updated employment status to ${status} for seafarer ${confirmation.seafarer.uniqueId}${notes ? ` - ${notes}` : ''}`,
      confirmation.seafarerId,
      confirmation.agencyId
    );

    res.json({
      message: 'Employment status updated successfully',
      confirmation: updatedConfirmation,
    });
  } catch (error) {
    logger.error('Update employment status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ==================== REPORT GENERATION ====================

export const generateReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { reportType, filters } = req.body;

    if (!reportType) {
      res.status(400).json({ error: 'Report type is required' });
      return;
    }

    let reportData: any = {};

    switch (reportType) {
      case 'USERS_SUMMARY':
        reportData = {
          totalUsers: await prisma.user.count(),
          verifiedUsers: await prisma.user.count({ where: { emailVerified: true } }),
          unverifiedUsers: await prisma.user.count({ where: { emailVerified: false } }),
          employedUsers: await prisma.user.count({ where: { employmentStatus: 'EMPLOYED' } }),
          unemployedUsers: await prisma.user.count({ where: { employmentStatus: 'UNEMPLOYED' } }),
          pendingUsers: await prisma.user.count({ where: { employmentStatus: 'PENDING_CONFIRMATION' } }),
        };
        break;

      case 'AGENCIES_SUMMARY':
        reportData = {
          totalAgencies: await prisma.manningAgency.count(),
          verifiedAgencies: await prisma.manningAgency.count({ where: { emailVerified: true } }),
          unverifiedAgencies: await prisma.manningAgency.count({ where: { emailVerified: false } }),
        };
        break;

      case 'DOCUMENTS_SUMMARY':
        reportData = {
          totalDocuments: await prisma.document.count(),
          verifiedDocuments: await prisma.document.count({ where: { verificationStatus: 'VERIFIED' } }),
          pendingDocuments: await prisma.document.count({ where: { verificationStatus: 'PENDING' } }),
          rejectedDocuments: await prisma.document.count({ where: { verificationStatus: 'REJECTED' } }),
        };
        break;

      case 'EMPLOYMENT_SUMMARY':
        reportData = {
          totalConfirmations: await prisma.employmentConfirmation.count(),
          employed: await prisma.employmentConfirmation.count({ where: { status: 'EMPLOYED' } }),
          unemployed: await prisma.employmentConfirmation.count({ where: { status: 'UNEMPLOYED' } }),
          pending: await prisma.employmentConfirmation.count({ where: { status: 'PENDING_CONFIRMATION' } }),
        };
        break;

      default:
        res.status(400).json({ error: 'Invalid report type' });
        return;
    }

    // Save report to database
    const report = await prisma.report.create({
      data: {
        reportType,
        filters: filters ? JSON.stringify(filters) : null,
        generatedBy: req.userId!,
        data: JSON.stringify(reportData),
      },
    });

    await createAuditLog(
      req.userId!,
      'REPORT_GENERATED',
      `Generated report: ${reportType}`
    );

    res.json({
      message: 'Report generated successfully',
      report: {
        id: report.id,
        reportType: report.reportType,
        data: reportData,
        createdAt: report.createdAt,
      },
    });
  } catch (error) {
    logger.error('Generate report error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAllReports = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20, reportType } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = reportType ? { reportType: reportType as string } : {};

    const [reports, total] = await Promise.all([
      prisma.report.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          admin: {
            select: {
              email: true,
              name: true,
            },
          },
        },
      }),
      prisma.report.count({ where }),
    ]);

    res.json({
      reports,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    logger.error('Get all reports error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getReportById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const report = await prisma.report.findUnique({
      where: { id },
      include: {
        admin: {
          select: {
            email: true,
            name: true,
          },
        },
      },
    });

    if (!report) {
      res.status(404).json({ error: 'Report not found' });
      return;
    }

    res.json({
      report: {
        ...report,
        data: report.data ? JSON.parse(report.data) : null,
        filters: report.filters ? JSON.parse(report.filters) : null,
      },
    });
  } catch (error) {
    logger.error('Get report by ID error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

