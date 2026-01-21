import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { EmploymentStatus } from '../generated/prisma/enums';
import logger from '../utils/logger';

export const confirmEmployment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== 'MANNING_AGENCY') {
      res.status(403).json({ error: 'Only manning agencies can confirm employment' });
      return;
    }

    const { seafarerUniqueId } = req.body;

    if (!seafarerUniqueId) {
      res.status(400).json({ error: 'Seafarer unique ID is required' });
      return;
    }

    // Find seafarer by unique ID
    const seafarer = await prisma.user.findUnique({
      where: { uniqueId: seafarerUniqueId },
    });

    if (!seafarer) {
      res.status(404).json({ error: 'Seafarer not found' });
      return;
    }

    // Check if seafarer has ongoing visa application
    const ongoingVisaApplication = await prisma.visaApplication.findFirst({
      where: {
        seafarerId: seafarer.id,
        status: {
          in: ['DRAFT', 'PENDING_DOCUMENTS', 'DOCUMENTS_SUBMITTED', 'BIOMETRICS_PENDING', 'BIOMETRICS_COLLECTED', 'SUBMITTED_TO_EMBASSY', 'UNDER_REVIEW'],
        },
      },
    });

    if (ongoingVisaApplication) {
      res.status(400).json({
        error: 'Cannot confirm employment. Seafarer has an ongoing visa application process. Please wait until the visa application is completed or cancelled.',
      });
      return;
    }

    // Check if seafarer has required documents
    const requiredDocs = await prisma.document.findMany({
      where: {
        userId: seafarer.id,
        type: { in: ['PASSPORT', 'SEAFARERS_RECORD_BOOK'] },
      },
    });

    if (requiredDocs.length < 2) {
      res.status(400).json({
        error: 'Seafarer must upload Passport and Seafarer\'s Record Book before employment confirmation',
      });
      return;
    }

    // Create or update employment confirmation
    const confirmation = await prisma.employmentConfirmation.upsert({
      where: {
        seafarerId_agencyId: {
          seafarerId: seafarer.id,
          agencyId: req.userId!,
        },
      },
      update: {
        status: EmploymentStatus.EMPLOYED,
        confirmedAt: new Date(),
        confirmedBy: req.userId,
      },
      create: {
        seafarerId: seafarer.id,
        agencyId: req.userId!,
        status: EmploymentStatus.EMPLOYED,
        confirmedAt: new Date(),
        confirmedBy: req.userId,
      },
    });

    // Update seafarer employment status
    await prisma.user.update({
      where: { id: seafarer.id },
      data: {
        employmentStatus: EmploymentStatus.EMPLOYED,
        currentEmployerId: req.userId!,
      },
    });

    res.json({
      message: 'Employment confirmed successfully',
      confirmation,
    });
  } catch (error) {
    logger.error('Employment confirmation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const hireSeafarerFromVisaApplication = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== 'MANNING_AGENCY') {
      res.status(403).json({ error: 'Only manning agencies can hire seafarers' });
      return;
    }

    const { visaApplicationId } = req.params;

    if (!visaApplicationId) {
      res.status(400).json({ error: 'Visa application ID is required' });
      return;
    }

    // Find the visa application and verify it belongs to the agency
    const visaApplication = await prisma.visaApplication.findUnique({
      where: { id: visaApplicationId },
      include: {
        seafarer: true,
        agency: true,
      },
    });

    if (!visaApplication) {
      res.status(404).json({ error: 'Visa application not found' });
      return;
    }

    // Verify the visa application belongs to the requesting agency
    if (visaApplication.agencyId !== req.userId) {
      res.status(403).json({ error: 'You can only hire seafarers from your own visa applications' });
      return;
    }

    // Verify the visa application status is AT_MANNING_AGENCY
    if (visaApplication.status !== 'AT_MANNING_AGENCY') {
      res.status(400).json({
        error: 'Can only hire seafarer when visa application status is AT_MANNING_AGENCY',
      });
      return;
    }

    const seafarer = visaApplication.seafarer;

    // Check if seafarer has required documents
    const requiredDocs = await prisma.document.findMany({
      where: {
        userId: seafarer.id,
        type: { in: ['PASSPORT', 'SEAFARERS_RECORD_BOOK'] },
      },
    });

    if (requiredDocs.length < 2) {
      res.status(400).json({
        error: 'Seafarer must upload Passport and Seafarer\'s Record Book before employment confirmation',
      });
      return;
    }

    // Create or update employment confirmation
    const confirmation = await prisma.employmentConfirmation.upsert({
      where: {
        seafarerId_agencyId: {
          seafarerId: seafarer.id,
          agencyId: req.userId!,
        },
      },
      update: {
        status: EmploymentStatus.EMPLOYED,
        confirmedAt: new Date(),
        confirmedBy: req.userId,
        notes: `Hired from visa application ${visaApplication.referenceNumber || visaApplication.id}`,
      },
      create: {
        seafarerId: seafarer.id,
        agencyId: req.userId!,
        status: EmploymentStatus.EMPLOYED,
        confirmedAt: new Date(),
        confirmedBy: req.userId,
        notes: `Hired from visa application ${visaApplication.referenceNumber || visaApplication.id}`,
      },
    });

    // Update seafarer employment status
    await prisma.user.update({
      where: { id: seafarer.id },
      data: {
        employmentStatus: EmploymentStatus.EMPLOYED,
        currentEmployerId: req.userId!,
      },
    });

    res.json({
      message: 'Seafarer hired successfully',
      confirmation,
      seafarer: {
        id: seafarer.id,
        uniqueId: seafarer.uniqueId,
        firstName: seafarer.firstName,
        lastName: seafarer.lastName,
        employmentStatus: EmploymentStatus.EMPLOYED,
      },
    });
  } catch (error) {
    logger.error('Hire seafarer from visa application error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const uploadDocumentForSeafarer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== 'MANNING_AGENCY') {
      res.status(403).json({ error: 'Only manning agencies can upload documents for seafarers' });
      return;
    }

    const { uniqueId } = req.params;
    const { documentType } = req.body;

    if (!uniqueId || !documentType) {
      res.status(400).json({ error: 'Seafarer unique ID and document type are required' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    // Find seafarer by unique ID
    const seafarer = await prisma.user.findUnique({
      where: { uniqueId },
    });

    if (!seafarer) {
      res.status(404).json({ error: 'Seafarer not found' });
      return;
    }

    // Any manning agency can upload documents for seafarers they can view
    // (same permission as viewing seafarer details)

    const { DocumentType } = await import('../generated/prisma/enums');
    
    // Validate document type
    const validTypes = Object.values(DocumentType) as string[];
    if (!validTypes.includes(documentType)) {
      res.status(400).json({ error: `Invalid document type: ${documentType}` });
      return;
    }

    // Delete existing document of the same type if it exists
    await prisma.document.deleteMany({
      where: {
        userId: seafarer.id,
        type: documentType as any,
      },
    });

    // Auto-verify Passport and Seafarer's Record Book documents
    const autoVerifyTypes = ['PASSPORT', 'SEAFARERS_RECORD_BOOK'];
    const isAutoVerified = autoVerifyTypes.includes(documentType);

    // Create new document
    const document = await prisma.document.create({
      data: {
        type: documentType as any,
        fileName: req.file.originalname,
        filePath: req.file.path,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        userId: seafarer.id,
        verificationStatus: isAutoVerified ? 'VERIFIED' : 'PENDING',
        verifiedAt: isAutoVerified ? new Date() : undefined,
      },
    });

    res.status(201).json({
      message: 'Document uploaded successfully',
      document,
    });
  } catch (error) {
    logger.error('Upload document for seafarer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getSeafarerByUniqueId = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== 'MANNING_AGENCY') {
      res.status(403).json({ error: 'Only manning agencies can access this' });
      return;
    }

    const { uniqueId } = req.params;

    const seafarer = await prisma.user.findUnique({
      where: { uniqueId },
      include: {
        documents: {
          where: {
            type: { in: ['PASSPORT', 'SEAFARERS_RECORD_BOOK'] },
          },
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
                id: true,
                companyName: true,
                agencyCode: true,
                email: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!seafarer) {
      res.status(404).json({ error: 'Seafarer not found' });
      return;
    }

    // Remove sensitive data
    const { passwordHash, emailVerificationToken, ...safeSeafarer } = seafarer;

    res.json({ seafarer: safeSeafarer });
  } catch (error) {
    logger.error('Get seafarer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateSeafarerRank = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== 'MANNING_AGENCY') {
      res.status(403).json({ error: 'Only manning agencies can update seafarer rank' });
      return;
    }

    const { uniqueId } = req.params;
    const { rank } = req.body;

    if (!rank) {
      res.status(400).json({ error: 'Rank is required' });
      return;
    }

    // Validate rank value
    const validRanks = ['CADETS', 'MESSMAN', 'GALLEY', 'MOTORMAN'];
    if (!validRanks.includes(rank)) {
      res.status(400).json({ error: `Invalid rank. Must be one of: ${validRanks.join(', ')}` });
      return;
    }

    // Find seafarer by unique ID
    const seafarer = await prisma.user.findUnique({
      where: { uniqueId },
    });

    if (!seafarer) {
      res.status(404).json({ error: 'Seafarer not found' });
      return;
    }

    // Update seafarer rank
    const updatedSeafarer = await prisma.user.update({
      where: { id: seafarer.id },
      data: { rank: rank as any },
    });

    // Remove sensitive data
    const { passwordHash, emailVerificationToken, ...safeSeafarer } = updatedSeafarer;

    res.json({
      message: 'Seafarer rank updated successfully',
      seafarer: safeSeafarer,
    });
  } catch (error) {
    logger.error('Update seafarer rank error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAgencySeafarers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== 'MANNING_AGENCY') {
      res.status(403).json({ error: 'Only manning agencies can access this' });
      return;
    }

    const { page = 1, limit = 20, search, employmentStatus, rank } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const agencyId = req.userId!;

    // Build where clause
    const where: any = {
      OR: [
        { currentEmployerId: agencyId },
        {
          employmentConfirmations: {
            some: {
              agencyId: agencyId,
            },
          },
        },
      ],
    };

    // Add search filter
    if (search) {
      where.AND = [
        {
          OR: [
            { firstName: { contains: search as string, mode: 'insensitive' as const } },
            { lastName: { contains: search as string, mode: 'insensitive' as const } },
            { email: { contains: search as string, mode: 'insensitive' as const } },
            { uniqueId: { contains: search as string, mode: 'insensitive' as const } },
            { seamanBookNumber: { contains: search as string, mode: 'insensitive' as const } },
          ],
        },
      ];
    }

    // Add employment status filter
    if (employmentStatus) {
      if (!where.AND) where.AND = [];
      where.AND.push({ employmentStatus: employmentStatus as string });
    }

    // Add rank filter
    if (rank) {
      if (!where.AND) where.AND = [];
      where.AND.push({ rank: rank as string });
    }

    // Get seafarers with pagination
    const [seafarers, total] = await Promise.all([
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
          birthday: true,
          address: true,
          uniqueId: true,
          seamanBookNumber: true,
          seamanBookIssueDate: true,
          seamanBookExpiryDate: true,
          seamanBookIssuingAuthority: true,
          educationalBackground: true,
          rank: true,
          emailVerified: true,
          employmentStatus: true,
          currentEmployerId: true,
          currentEmployer: {
            select: {
              id: true,
              companyName: true,
              agencyCode: true,
            },
          },
          documents: {
            where: {
              type: { in: ['PASSPORT', 'SEAFARERS_RECORD_BOOK'] },
            },
            select: {
              id: true,
              type: true,
              verificationStatus: true,
            },
          },
          employmentConfirmations: {
            where: {
              agencyId: agencyId,
            },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    // Remove sensitive data
    const safeSeafarers = seafarers.map((seafarer) => {
      const { ...safeSeafarer } = seafarer;
      return safeSeafarer;
    });

    res.json({
      seafarers: safeSeafarers,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    logger.error('Get agency seafarers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getMyEmploymentHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== 'SEAFARER') {
      res.status(403).json({ error: 'Only seafarers can access their employment history' });
      return;
    }

    const seafarerId = req.userId!;

    // Get all employment confirmations for this seafarer
    const employmentHistory = await prisma.employmentConfirmation.findMany({
      where: {
        seafarerId,
      },
      include: {
        agency: {
          select: {
            id: true,
            companyName: true,
            agencyCode: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json({ employmentHistory });
  } catch (error) {
    logger.error('Get my employment history error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAgencySeafarersStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== 'MANNING_AGENCY') {
      res.status(403).json({ error: 'Only manning agencies can access this' });
      return;
    }

    const agencyId = req.userId!;

    // Get all seafarers for this agency
    const where = {
      OR: [
        { currentEmployerId: agencyId },
        {
          employmentConfirmations: {
            some: {
              agencyId: agencyId,
            },
          },
        },
      ],
    };

    // Get statistics
    const [
      totalSeafarers,
      employedCount,
      unemployedCount,
      pendingCount,
      cadetsCount,
      messmanCount,
      galleyCount,
      motormanCount,
      verifiedEmailCount,
      unverifiedEmailCount,
      withDocumentsCount,
      withoutDocumentsCount,
    ] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.count({ where: { ...where, employmentStatus: 'EMPLOYED' } }),
      prisma.user.count({ where: { ...where, employmentStatus: 'UNEMPLOYED' } }),
      prisma.user.count({ where: { ...where, employmentStatus: 'PENDING_CONFIRMATION' } }),
      prisma.user.count({ where: { ...where, rank: 'CADETS' } }),
      prisma.user.count({ where: { ...where, rank: 'MESSMAN' } }),
      prisma.user.count({ where: { ...where, rank: 'GALLEY' } }),
      prisma.user.count({ where: { ...where, rank: 'MOTORMAN' } }),
      prisma.user.count({ where: { ...where, emailVerified: true } }),
      prisma.user.count({ where: { ...where, emailVerified: false } }),
      prisma.user.count({
        where: {
          ...where,
          documents: {
            some: {
              type: { in: ['PASSPORT', 'SEAFARERS_RECORD_BOOK'] },
            },
          },
        },
      }),
      prisma.user.count({
        where: {
          ...where,
          documents: {
            none: {
              type: { in: ['PASSPORT', 'SEAFARERS_RECORD_BOOK'] },
            },
          },
        },
      }),
    ]);

    res.json({
      stats: {
        total: totalSeafarers,
        employment: {
          employed: employedCount,
          unemployed: unemployedCount,
          pending: pendingCount,
        },
        rank: {
          cadets: cadetsCount,
          messman: messmanCount,
          galley: galleyCount,
          motorman: motormanCount,
        },
        verification: {
          emailVerified: verifiedEmailCount,
          emailUnverified: unverifiedEmailCount,
        },
        documents: {
          withDocuments: withDocumentsCount,
          withoutDocuments: withoutDocumentsCount,
        },
      },
    });
  } catch (error) {
    logger.error('Get agency seafarers stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

