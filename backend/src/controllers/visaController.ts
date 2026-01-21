import { Response } from "express";
import { AuthRequest } from "../middleware/auth";
import prisma from "../config/database";
import logger from "../utils/logger";
import { VisaStatus, VisaType, DocumentType } from "../generated/prisma/enums";
import { getBiometricsStatus } from "../utils/biometricsExpiration";
import { getVisaExpirationStatus } from "../utils/visaExpiration";
import { createEmbassyForVisa } from "./embassyController";
import {
  validateRequiredDocuments,
  checkDocumentStatus,
  getRequiredDocumentsForVisa,
} from "../utils/visaRequiredDocuments";
import {
  shouldAdvanceToReview,
  getProcessingStatus,
} from "../utils/visaProcessingTime";
import crypto from "crypto";

/**
 * Generate visa reference number
 */
const generateVisaReferenceNumber = (
  country: string,
  visaType: VisaType
): string => {
  const countryCode = country.substring(0, 3).toUpperCase();
  const typeCode = visaType.substring(0, 2).toUpperCase();
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `VISA-${countryCode}-${typeCode}-${timestamp}-${random}`;
};

/**
 * Auto-advance visa application status if 3 days have passed since submission
 */
const autoAdvanceVisaStatus = async (application: any): Promise<void> => {
  if (
    application.status === VisaStatus.SUBMITTED_TO_EMBASSY &&
    application.submittedAt &&
    shouldAdvanceToReview(application.submittedAt)
  ) {
    try {
      await prisma.visaApplication.update({
        where: { id: application.id },
        data: {
          status: VisaStatus.UNDER_REVIEW,
          reviewStartedAt: new Date(),
        },
      });
      logger.info(
        `Auto-advanced visa application ${application.id} from SUBMITTED_TO_EMBASSY to UNDER_REVIEW`
      );
    } catch (error) {
      logger.error(
        `Error auto-advancing visa application ${application.id}:`,
        error
      );
    }
  }
};

export const createVisaApplication = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "MANNING_AGENCY") {
      res
        .status(403)
        .json({ error: "Only manning agencies can create visa applications" });
      return;
    }

    const { seafarerId, country, visaType, travelDate, purpose, embassyId } =
      req.body;

    if (!seafarerId || !country || !visaType) {
      res
        .status(400)
        .json({ error: "Seafarer ID, country, and visa type are required" });
      return;
    }

    // Validate visa type
    if (!Object.values(VisaType).includes(visaType)) {
      res.status(400).json({ error: "Invalid visa type" });
      return;
    }

    // Check if seafarer exists
    const seafarer = await prisma.user.findUnique({
      where: { id: seafarerId },
    });

    if (!seafarer) {
      res.status(404).json({ error: "Seafarer not found" });
      return;
    }

    // Check biometrics status
    // IMPORTANT: If biometrics are expired, ALWAYS require face-to-face appointment (regardless of visa status)
    const biometrics = await prisma.biometrics.findUnique({
      where: { seafarerId },
    });

    let requiresBiometrics = true;
    let requiresAppointment = true;
    let biometricsCollected = false;
    let biometricsId: string | null = null;

    if (biometrics) {
      const status = getBiometricsStatus(biometrics.expiresAt);
      if (status.status === "VALID") {
        // Valid biometrics = no appointment needed, can proceed online
        requiresBiometrics = false;
        requiresAppointment = false;
        biometricsCollected = true;
        biometricsId = biometrics.id;
      } else {
        // Expired or missing biometrics = ALWAYS require face-to-face appointment
        requiresBiometrics = true;
        requiresAppointment = true;
      }
    } else {
      // No biometrics = require appointment
      requiresBiometrics = true;
      requiresAppointment = true;
    }

    // Check for existing visas and expiration
    const existingVisas = await prisma.visaApplication.findMany({
      where: {
        seafarerId,
        country,
        status: { in: ["APPROVED", "ISSUED", "COLLECTED"] },
      },
      orderBy: { createdAt: "desc" },
    });

    // Generate reference number
    const referenceNumber = generateVisaReferenceNumber(country, visaType);

    // Create visa application
    const visaApplication = await prisma.visaApplication.create({
      data: {
        seafarerId,
        agencyId: req.userId!,
        embassyId: embassyId || null,
        country,
        visaType,
        travelDate: travelDate ? new Date(travelDate) : null,
        purpose,
        referenceNumber,
        requiresBiometrics,
        requiresAppointment,
        biometricsCollected,
        biometricsId,
        status: VisaStatus.DRAFT,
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
        biometrics: biometrics ? true : false,
      },
    });

    res.status(201).json({
      message: "Visa application created successfully",
      application: visaApplication,
      biometricsStatus: biometrics
        ? getBiometricsStatus(biometrics.expiresAt)
        : { status: "MISSING" },
      existingVisas: existingVisas.map((v) => ({
        ...v,
        expirationStatus: v.expiryDate
          ? getVisaExpirationStatus(new Date(v.expiryDate))
          : null,
      })),
    });
  } catch (error) {
    logger.error("Create visa application error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getVisaApplications = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { status, country, page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    // Auto-advance applications that need it (batch process for efficiency)
    if (req.userRole === "EMBASSY" || req.userRole === "ADMIN") {
      const applicationsToAdvance = await prisma.visaApplication.findMany({
        where: {
          status: VisaStatus.SUBMITTED_TO_EMBASSY,
          submittedAt: {
            lte: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
          },
        },
        select: { id: true, submittedAt: true },
      });

      for (const app of applicationsToAdvance) {
        if (shouldAdvanceToReview(app.submittedAt)) {
          try {
            await prisma.visaApplication.update({
              where: { id: app.id },
              data: {
                status: VisaStatus.UNDER_REVIEW,
                reviewStartedAt: new Date(),
              },
            });
            logger.info(
              `Auto-advanced visa application ${app.id} from SUBMITTED_TO_EMBASSY to UNDER_REVIEW`
            );
          } catch (error) {
            logger.error(
              `Error auto-advancing visa application ${app.id}:`,
              error
            );
          }
        }
      }
    }

    let where: any = {};

    // Exclude deleted applications for non-admin users
    if (req.userRole !== "ADMIN") {
      where.deletedAt = null;
    }

    if (req.userRole === "MANNING_AGENCY") {
      where.agencyId = req.userId;
    } else if (req.userRole === "EMBASSY") {
      where.embassyId = req.userId;
    } else if (req.userRole !== "ADMIN") {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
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
              email: true,
            },
          },
          biometrics: true,
          appointmentSlot: true,
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: Number(limit),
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
    logger.error("Get visa applications error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getVisaApplicationById = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const application = await prisma.visaApplication.findUnique({
      where: { id },
      include: {
        seafarer: {
          select: {
            id: true,
            firstName: true,
            middleName: true,
            lastName: true,
            uniqueId: true,
            email: true,
            birthday: true,
            address: true,
            employmentStatus: true,
            currentEmployerId: true,
          },
        },
        agency: {
          select: {
            id: true,
            companyName: true,
            agencyCode: true,
            email: true,
          },
        },
        embassy: {
          select: {
            id: true,
            name: true,
            country: true,
            email: true,
            address: true,
            phone: true,
          },
        },
        biometrics: true,
        appointmentSlot: true,
        documents: true,
      },
    });

    if (!application) {
      res.status(404).json({ error: "Visa application not found" });
      return;
    }

    // Check permissions
    if (
      req.userRole === "MANNING_AGENCY" &&
      application.agencyId !== req.userId
    ) {
      res.status(403).json({ error: "Access denied" });
      return;
    }

    if (req.userRole === "EMBASSY" && application.embassyId !== req.userId) {
      res.status(403).json({ error: "Access denied" });
      return;
    }

    // Auto-advance status if needed
    await autoAdvanceVisaStatus(application);

    // Fetch updated application if status was changed
    const updatedApplication = await prisma.visaApplication.findUnique({
      where: { id },
      include: {
        seafarer: {
          select: {
            id: true,
            firstName: true,
            middleName: true,
            lastName: true,
            uniqueId: true,
            email: true,
            employmentStatus: true,
            currentEmployerId: true,
            birthday: true,
            address: true,
          },
        },
        agency: {
          select: {
            id: true,
            companyName: true,
            agencyCode: true,
            email: true,
          },
        },
        embassy: {
          select: {
            id: true,
            name: true,
            country: true,
            email: true,
            address: true,
            phone: true,
          },
        },
        biometrics: true,
        appointmentSlot: true,
        documents: true,
      },
    });

    res.json({ application: updatedApplication || application });
  } catch (error) {
    logger.error("Get visa application error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getVisaApplicationsBySeafarer = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "MANNING_AGENCY" && req.userRole !== "ADMIN") {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }

    const { seafarerId } = req.params;

    const applications = await prisma.visaApplication.findMany({
      where: { seafarerId },
      include: {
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
        biometrics: true,
        appointmentSlot: true,
        documents: {
          orderBy: { uploadedAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ applications });
  } catch (error) {
    logger.error("Get visa applications by seafarer error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Get visa applications for the authenticated seafarer
 */
export const getMyVisaApplications = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "SEAFARER") {
      res.status(403).json({ error: "Only seafarers can access their own visa applications" });
      return;
    }

    const seafarerId = req.userId!;

    const applications = await prisma.visaApplication.findMany({
      where: { 
        seafarerId,
        deletedAt: null, // Exclude deleted applications
      },
      include: {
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
        biometrics: {
          select: {
            id: true,
            expiresAt: true,
            collectedAt: true,
          },
        },
        appointmentSlot: {
          select: {
            id: true,
            scheduledDate: true,
            scheduledTime: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ applications });
  } catch (error) {
    logger.error("Get my visa applications error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const checkOngoingVisaApplication = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { seafarerId } = req.params;

    const ongoingApplication = await prisma.visaApplication.findFirst({
      where: {
        seafarerId,
        deletedAt: null, // Exclude deleted applications
        status: {
          in: [
            VisaStatus.DRAFT,
            VisaStatus.PENDING_DOCUMENTS,
            VisaStatus.DOCUMENTS_SUBMITTED,
            VisaStatus.BIOMETRICS_PENDING,
            VisaStatus.BIOMETRICS_COLLECTED,
            VisaStatus.SUBMITTED_TO_EMBASSY,
            VisaStatus.UNDER_REVIEW,
          ],
        },
      },
    });

    res.json({
      hasOngoingApplication: !!ongoingApplication,
      application: ongoingApplication || null,
    });
  } catch (error) {
    logger.error("Check ongoing visa application error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateVisaApplication = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { travelDate, purpose, notes, status, embassyId } = req.body;

    const application = await prisma.visaApplication.findUnique({
      where: { id },
    });

    if (!application) {
      res.status(404).json({ error: "Visa application not found" });
      return;
    }

    // Check permissions
    if (
      req.userRole === "MANNING_AGENCY" &&
      application.agencyId !== req.userId
    ) {
      res.status(403).json({ error: "Access denied" });
      return;
    }

    // Prevent editing once application is submitted to embassy (unless user is EMBASSY or ADMIN)
    const nonEditableStatuses: string[] = [
      VisaStatus.SUBMITTED_TO_EMBASSY,
      VisaStatus.UNDER_REVIEW,
      VisaStatus.APPROVED,
      VisaStatus.REJECTED,
      VisaStatus.ISSUED,
      VisaStatus.COLLECTED,
      VisaStatus.CANCELLED,
    ];

    if (
      nonEditableStatuses.includes(application.status) &&
      req.userRole === "MANNING_AGENCY"
    ) {
      res.status(400).json({
        error:
          "This application has been submitted to the embassy and cannot be edited. Please contact the embassy if you need to make changes or cancel the application.",
      });
      return;
    }

    const updateData: any = {};

    // If embassyId is provided, validate it exists
    if (embassyId !== undefined) {
      const embassy = await prisma.embassy.findUnique({
        where: { id: embassyId },
      });
      if (!embassy) {
        res.status(400).json({ error: "Embassy not found" });
        return;
      }
      updateData.embassyId = embassyId;
    }
    if (travelDate !== undefined)
      updateData.travelDate = travelDate ? new Date(travelDate) : null;
    if (purpose !== undefined) updateData.purpose = purpose;
    if (notes !== undefined) updateData.notes = notes;
    if (status !== undefined && req.userRole === "EMBASSY")
      updateData.status = status;

    const updatedApplication = await prisma.visaApplication.update({
      where: { id },
      data: updateData,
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
        agency: {
          select: {
            id: true,
            companyName: true,
            agencyCode: true,
          },
        },
      },
    });

    res.json({
      message: "Visa application updated successfully",
      application: updatedApplication,
    });
  } catch (error) {
    logger.error("Update visa application error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const uploadVisaDocument = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "MANNING_AGENCY") {
      res
        .status(403)
        .json({ error: "Only manning agencies can upload visa documents" });
      return;
    }

    const { id } = req.params;
    const { documentType } = req.body;

    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }

    if (!documentType) {
      res.status(400).json({ error: "Document type is required" });
      return;
    }

    const application = await prisma.visaApplication.findUnique({
      where: { id },
    });

    if (!application) {
      res.status(404).json({ error: "Visa application not found" });
      return;
    }

    if (application.agencyId !== req.userId) {
      res.status(403).json({ error: "Access denied" });
      return;
    }

    // Validate document type
    const validTypes: string[] = [
      "VISA_APPLICATION_FORM",
      "VISA_PHOTO",
      "VISA_INVITATION_LETTER",
      "VISA_GUARANTEE_LETTER",
      "CONTRACT",
      "GUARANTEE_LETTER",
      "INVITATION_LETTER",
      "VISA_OTHER",
    ];
    if (!validTypes.includes(documentType)) {
      res
        .status(400)
        .json({
          error: `Invalid document type. Must be one of: ${validTypes.join(
            ", "
          )}`,
        });
      return;
    }

    // Create document
    const document = await prisma.document.create({
      data: {
        visaApplicationId: id,
        type: documentType as any,
        fileName: req.file.originalname,
        filePath: req.file.path,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
      },
    });

    res.status(201).json({
      message: "Document uploaded successfully",
      document,
    });
  } catch (error) {
    logger.error("Upload visa document error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const submitToEmbassy = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "MANNING_AGENCY") {
      res
        .status(403)
        .json({ error: "Only manning agencies can submit visa applications" });
      return;
    }

    const { id } = req.params;
    const { embassyId, country } = req.body;

    const application = await prisma.visaApplication.findUnique({
      where: { id },
      include: {
        documents: true,
        biometrics: true,
      },
    });

    if (!application) {
      res.status(404).json({ error: "Visa application not found" });
      return;
    }

    if (application.agencyId !== req.userId) {
      res.status(403).json({ error: "Access denied" });
      return;
    }

    // Validate status - allow submission from DRAFT, DOCUMENTS_SUBMITTED, or BIOMETRICS_COLLECTED
    const allowedStatuses: VisaStatus[] = [
      VisaStatus.DRAFT,
      VisaStatus.DOCUMENTS_SUBMITTED,
      VisaStatus.BIOMETRICS_COLLECTED,
    ];
    if (!allowedStatuses.includes(application.status)) {
      res
        .status(400)
        .json({
          error: "Application cannot be submitted in its current status",
        });
      return;
    }

    // Validate required documents (SRB and Passport) - these are linked to the seafarer, not the visa application
    const seafarerDocuments = await prisma.document.findMany({
      where: {
        userId: application.seafarerId,
        type: {
          in: [DocumentType.PASSPORT, DocumentType.SEAFARERS_RECORD_BOOK],
        },
      },
    });

    const documentValidation = validateRequiredDocuments(seafarerDocuments);
    if (!documentValidation.isValid) {
      const missingNames = documentValidation.missing.map((type) =>
        type === DocumentType.PASSPORT
          ? "Passport"
          : "Seafarer's Record Book (SRB)"
      );
      const unverifiedNames = documentValidation.unverified.map((type) =>
        type === DocumentType.PASSPORT
          ? "Passport"
          : "Seafarer's Record Book (SRB)"
      );

      let errorMsg = "Required documents missing or not verified: ";
      if (documentValidation.missing.length > 0) {
        errorMsg += `Missing: ${missingNames.join(", ")}. `;
      }
      if (documentValidation.unverified.length > 0) {
        errorMsg += `Not verified: ${unverifiedNames.join(", ")}. `;
      }
      errorMsg +=
        "Please upload and verify both Passport and SRB before submitting.";

      res.status(400).json({ error: errorMsg });
      return;
    }

    // Validate biometrics/appointment status
    if (application.requiresBiometrics && !application.biometricsCollected) {
      // Check if appointment is scheduled and completed
      if (!application.appointmentScheduled || !application.appointmentSlotId) {
        res.status(400).json({
          error:
            "Biometrics collection appointment must be scheduled and completed before submission. Please schedule an appointment first.",
        });
        return;
      }

      // Check appointment status
      const appointmentSlot = await prisma.appointmentSlot.findUnique({
        where: { id: application.appointmentSlotId },
      });

      if (!appointmentSlot || appointmentSlot.status !== "COMPLETED") {
        res.status(400).json({
          error:
            "Biometrics collection appointment must be completed before submission. Please attend the scheduled appointment.",
        });
        return;
      }
    }

    let finalEmbassyId = embassyId;

    // If no embassy ID provided, auto-create embassy
    if (!finalEmbassyId) {
      const { embassy, password } = await createEmbassyForVisa(
        country || application.country,
        `${application.country} Embassy`
      );
      finalEmbassyId = embassy.id;
      logger.info(
        `Auto-created embassy ${embassy.email} with temporary password for visa application ${id}`
      );
    }

    // Check if we should auto-advance to UNDER_REVIEW (shouldn't happen on new submission, but check anyway)
    const submittedAt = new Date();
    const shouldAutoAdvance = shouldAdvanceToReview(submittedAt); // Will be false for new submissions

    // Update application
    const updatedApplication = await prisma.visaApplication.update({
      where: { id },
      data: {
        embassyId: finalEmbassyId,
        status: shouldAutoAdvance
          ? VisaStatus.UNDER_REVIEW
          : VisaStatus.SUBMITTED_TO_EMBASSY,
        submittedAt,
        reviewStartedAt: shouldAutoAdvance ? submittedAt : null,
      },
      include: {
        embassy: {
          select: {
            id: true,
            name: true,
            email: true,
            country: true,
          },
        },
        seafarer: {
          select: {
            id: true,
            firstName: true,
            middleName: true,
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
    });

    res.json({
      message: "Visa application submitted to embassy successfully",
      application: updatedApplication,
    });
  } catch (error) {
    logger.error("Submit to embassy error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Update visa status for manning agency (pickup workflow)
 */
export const updateVisaStatusByAgency = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "MANNING_AGENCY") {
      res.status(403).json({ error: "Only manning agencies can update pickup status" });
      return;
    }

    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      res.status(400).json({ error: "Status is required" });
      return;
    }

    // Validate allowed statuses for pickup workflow
    const allowedStatuses = [
      "PICKUP_IN_PROGRESS",
      "PICKED_UP",
      "AT_MANNING_AGENCY",
    ];

    if (!allowedStatuses.includes(status)) {
      res.status(400).json({
        error: `Invalid status. Allowed statuses for pickup workflow: ${allowedStatuses.join(", ")}`,
      });
      return;
    }

    const application = await prisma.visaApplication.findUnique({
      where: { id },
      include: {
        agency: true,
      },
    });

    if (!application) {
      res.status(404).json({ error: "Visa application not found" });
      return;
    }

    // Check if agency owns this application
    if (application.agencyId !== req.userId) {
      res.status(403).json({ error: "Access denied. You can only update status for your own applications." });
      return;
    }

    // Validate status transitions
    const currentStatus = application.status;
    
    if (status === "PICKUP_IN_PROGRESS") {
      if (currentStatus !== "READY_FOR_PICKUP") {
        res.status(400).json({
          error: "Can only mark as 'Pickup In Progress' when status is 'Ready for Pickup'",
        });
        return;
      }
    } else if (status === "PICKED_UP") {
      if (currentStatus !== "PICKUP_IN_PROGRESS") {
        res.status(400).json({
          error: "Can only mark as 'Picked Up' when status is 'Pickup In Progress'",
        });
        return;
      }
    } else if (status === "AT_MANNING_AGENCY") {
      if (currentStatus !== "PICKED_UP") {
        res.status(400).json({
          error: "Can only mark as 'At Manning Agency' when status is 'Picked Up'",
        });
        return;
      }
    }

    const updateData: any = {
      status: status as VisaStatus,
    };

    // Set timestamps for status changes
    if (status === "PICKED_UP") {
      updateData.pickedUpAt = new Date();
    } else if (status === "AT_MANNING_AGENCY") {
      updateData.receivedAtAgency = new Date();
    }

    const updatedApplication = await prisma.visaApplication.update({
      where: { id },
      data: updateData,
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
        embassy: {
          select: {
            id: true,
            name: true,
            country: true,
          },
        },
      },
    });

    res.json({
      message: "Visa status updated successfully",
      application: updatedApplication,
    });
  } catch (error) {
    logger.error("Update visa status by agency error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateVisaStatus = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "EMBASSY") {
      res.status(403).json({ error: "Only embassies can update visa status" });
      return;
    }

    const { id } = req.params;
    const { status, rejectionReason, expiryDate } = req.body;

    const application = await prisma.visaApplication.findUnique({
      where: { id },
    });

    if (!application) {
      res.status(404).json({ error: "Visa application not found" });
      return;
    }

    if (application.embassyId !== req.userId) {
      res.status(403).json({ error: "Access denied" });
      return;
    }

    // Auto-advance from SUBMITTED_TO_EMBASSY to UNDER_REVIEW if 3 days have passed
    let finalStatus = status as VisaStatus;
    if (
      application.status === VisaStatus.SUBMITTED_TO_EMBASSY &&
      shouldAdvanceToReview(application.submittedAt)
    ) {
      finalStatus = VisaStatus.UNDER_REVIEW;
      logger.info(
        `Auto-advancing visa application ${id} from SUBMITTED_TO_EMBASSY to UNDER_REVIEW (3 days elapsed)`
      );
    }

    const updateData: any = {
      status: finalStatus,
    };

    // Set reviewStartedAt when moving to UNDER_REVIEW
    if (
      finalStatus === VisaStatus.UNDER_REVIEW &&
      application.status !== VisaStatus.UNDER_REVIEW
    ) {
      updateData.reviewStartedAt = new Date();
    }

    if (finalStatus === VisaStatus.APPROVED) {
      updateData.approvedAt = new Date();
    } else if (finalStatus === VisaStatus.REJECTED) {
      updateData.rejectionReason = rejectionReason;
    } else if (finalStatus === VisaStatus.ISSUED) {
      updateData.issuedAt = new Date();
      if (expiryDate) {
        updateData.expiryDate = new Date(expiryDate);
      }
    }

    const updatedApplication = await prisma.visaApplication.update({
      where: { id },
      data: updateData,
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
        agency: {
          select: {
            id: true,
            companyName: true,
            agencyCode: true,
          },
        },
      },
    });

    res.json({
      message: "Visa status updated successfully",
      application: updatedApplication,
    });
  } catch (error) {
    logger.error("Update visa status error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getAvailableEmbassies = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { country, visaType } = req.query;

    if (!country || !visaType) {
      res.status(400).json({ error: "Country and visa type are required" });
      return;
    }

    // Find embassies that support the country and visa type
    const allEmbassies = await prisma.embassy.findMany({
      select: {
        id: true,
        name: true,
        country: true,
        email: true,
        address: true,
        phone: true,
        supportedCountries: true,
        supportedVisaTypes: true,
      },
    });

    // Filter embassies that support the country and visa type
    const embassies = allEmbassies.filter((embassy) => {
      const supportsCountry =
        embassy.supportedCountries.includes(country as string) ||
        embassy.country === country;
      const supportsVisaType =
        embassy.supportedVisaTypes.length === 0 ||
        embassy.supportedVisaTypes.includes(visaType as VisaType);
      return supportsCountry && supportsVisaType;
    });

    res.json({ embassies });
  } catch (error) {
    logger.error("Get available embassies error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const checkBiometricsStatus = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { seafarerId } = req.params;

    const biometrics = await prisma.biometrics.findUnique({
      where: { seafarerId },
    });

    if (!biometrics) {
      res.json({
        status: "MISSING",
        needsCollection: true,
      });
      return;
    }

    const status = getBiometricsStatus(biometrics.expiresAt);

    res.json({
      status: status.status,
      needsCollection:
        status.status === "EXPIRED" || status.status === "MISSING",
      expiresAt: biometrics.expiresAt,
      collectedAt: biometrics.collectedAt,
      daysUntilExpiration: status.daysUntilExpiration,
    });
  } catch (error) {
    logger.error("Check biometrics status error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const checkVisaExpiration = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { seafarerId } = req.params;

    const visas = await prisma.visaApplication.findMany({
      where: {
        seafarerId,
        status: {
          in: [VisaStatus.APPROVED, VisaStatus.ISSUED, VisaStatus.COLLECTED],
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const visaStatuses = visas.map((visa) => ({
      ...visa,
      expirationStatus: visa.expiryDate
        ? getVisaExpirationStatus(new Date(visa.expiryDate))
        : null,
    }));

    res.json({ visas: visaStatuses });
  } catch (error) {
    logger.error("Check visa expiration error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getRequiredDocumentsStatus = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const application = await prisma.visaApplication.findUnique({
      where: { id },
      include: {
        seafarer: {
          select: { id: true },
        },
      },
    });

    if (!application) {
      res.status(404).json({ error: "Visa application not found" });
      return;
    }

    // Check authorization
    if (
      req.userRole === "MANNING_AGENCY" &&
      application.agencyId !== req.userId
    ) {
      res.status(403).json({ error: "Access denied" });
      return;
    }
    if (req.userRole === "EMBASSY" && application.embassyId !== req.userId) {
      res.status(403).json({ error: "Access denied" });
      return;
    }

    // Get seafarer documents (SRB and Passport are linked to seafarer, not visa application)
    const seafarerDocuments = await prisma.document.findMany({
      where: {
        userId: application.seafarerId,
        type: {
          in: [DocumentType.PASSPORT, DocumentType.SEAFARERS_RECORD_BOOK],
        },
      },
    });

    // Get visa application documents (CONTRACT, GUARANTEE_LETTER, INVITATION_LETTER, VISA_PHOTO)
    const visaApplicationDocuments = await prisma.document.findMany({
      where: {
        visaApplicationId: application.id,
        type: {
          in: [
            DocumentType.CONTRACT,
            DocumentType.GUARANTEE_LETTER,
            DocumentType.INVITATION_LETTER,
            DocumentType.VISA_PHOTO,
          ],
        },
      },
    });

    // Validate seafarer documents (not visa application documents)
    const validation = validateRequiredDocuments(seafarerDocuments);

    // Get required seafarer documents
    const requiredSeafarerDocs = getRequiredDocumentsForVisa();
    const seafarerDocsWithDetails = requiredSeafarerDocs.map((requiredType) => {
      const doc = seafarerDocuments.find((d) => d.type === requiredType);
      return {
        type: requiredType,
        uploaded: !!doc,
        verified: true, // No longer checking verification status - embassy will verify manually
        documentId: doc?.id,
        fileName: doc?.fileName,
        filePath: doc?.filePath,
        uploadedAt: doc?.uploadedAt ? doc.uploadedAt.toISOString() : undefined,
        verifiedAt: doc?.verifiedAt ? doc.verifiedAt.toISOString() : undefined,
      };
    });

    // Get required visa application documents
    const requiredVisaDocs = [
      DocumentType.CONTRACT,
      DocumentType.GUARANTEE_LETTER,
      DocumentType.INVITATION_LETTER,
      DocumentType.VISA_PHOTO,
    ];
    const visaDocsWithDetails = requiredVisaDocs.map((requiredType) => {
      const doc = visaApplicationDocuments.find((d) => d.type === requiredType);
      return {
        type: requiredType,
        uploaded: !!doc,
        verified: true, // No longer checking verification status - embassy will verify manually
        documentId: doc?.id,
        fileName: doc?.fileName,
        filePath: doc?.filePath,
        uploadedAt: doc?.uploadedAt ? doc.uploadedAt.toISOString() : undefined,
        verifiedAt: doc?.verifiedAt ? doc.verifiedAt.toISOString() : undefined,
      };
    });

    // Combine all documents
    const allDocuments = [...seafarerDocsWithDetails, ...visaDocsWithDetails];

    // Check if all documents are uploaded (no verification check)
    const missingSeafarerDocs = requiredSeafarerDocs.filter(
      (type) => !seafarerDocuments.find((d) => d.type === type)
    );
    const missingVisaDocs = requiredVisaDocs.filter(
      (type) => !visaApplicationDocuments.find((d) => d.type === type)
    );
    const allValid =
      missingSeafarerDocs.length === 0 && missingVisaDocs.length === 0;

    res.json({
      documents: allDocuments,
      isValid: allValid,
      missing: [...missingSeafarerDocs, ...missingVisaDocs],
      unverified: [], // No longer tracking unverified documents
    });
  } catch (error) {
    logger.error("Get required documents status error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getVisaApplicationTimeline = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const application = await prisma.visaApplication.findUnique({
      where: { id },
      include: {
        documents: true,
        biometrics: true,
        appointmentSlot: true,
        seafarer: {
          select: {
            id: true,
            firstName: true,
            middleName: true,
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
        embassy: {
          select: {
            id: true,
            name: true,
            country: true,
          },
        },
      },
    });

    if (!application) {
      res.status(404).json({ error: "Visa application not found" });
      return;
    }

    // Check authorization
    if (
      req.userRole === "MANNING_AGENCY" &&
      application.agencyId !== req.userId
    ) {
      res.status(403).json({ error: "Access denied" });
      return;
    }
    if (req.userRole === "EMBASSY" && application.embassyId !== req.userId) {
      res.status(403).json({ error: "Access denied" });
      return;
    }

    // Get processing status
    const processingStatus = getProcessingStatus(
      application.submittedAt,
      application.status
    );

    // Get document status - Passport and SRB are linked to seafarer, not visa application
    const seafarerDocuments = await prisma.document.findMany({
      where: {
        userId: application.seafarerId,
        type: {
          in: [DocumentType.PASSPORT, DocumentType.SEAFARERS_RECORD_BOOK],
        },
      },
    });
    const documentValidation = validateRequiredDocuments(seafarerDocuments);

    // Build timeline
    const timeline: Array<{
      status: string;
      label: string;
      completed: boolean;
      timestamp: string | null;
    }> = [
      {
        status: "DRAFT",
        label: "Application Created",
        completed: application.status !== VisaStatus.DRAFT,
        timestamp: application.applicationDate
          ? application.applicationDate.toISOString()
          : null,
      },
    ];

    if (application.status !== VisaStatus.DRAFT) {
      timeline.push({
        status: "DOCUMENTS_SUBMITTED",
        label: "Documents Submitted",
        completed: [
          "DOCUMENTS_SUBMITTED",
          "BIOMETRICS_PENDING",
          "BIOMETRICS_COLLECTED",
          "SUBMITTED_TO_EMBASSY",
          "UNDER_REVIEW",
          "APPROVED",
          "REJECTED",
          "ISSUED",
          "COLLECTED",
        ].includes(application.status as string),
        timestamp: null, // We don't track this separately, could be added to schema
      });
    }

    if (application.requiresAppointment && application.appointmentSlotId) {
      timeline.push({
        status: "BIOMETRICS_PENDING",
        label: "Appointment Scheduled",
        completed: application.appointmentScheduled,
        timestamp: application.appointmentSlot?.createdAt
          ? application.appointmentSlot.createdAt.toISOString()
          : null,
      });

      timeline.push({
        status: "BIOMETRICS_COLLECTED",
        label: "Biometrics Collected",
        completed: application.biometricsCollected,
        timestamp:
          application.appointmentSlot?.status === "COMPLETED" &&
          application.appointmentSlot.updatedAt
            ? application.appointmentSlot.updatedAt.toISOString()
            : null,
      });
    }

    if (application.submittedAt) {
      timeline.push({
        status: "SUBMITTED_TO_EMBASSY",
        label: "Submitted to Embassy",
        completed: true,
        timestamp: application.submittedAt
          ? application.submittedAt.toISOString()
          : null,
      });

      if (
        processingStatus.shouldAdvance ||
        application.status === VisaStatus.UNDER_REVIEW
      ) {
        timeline.push({
          status: "UNDER_REVIEW",
          label: "Under Review",
          completed: [
            "UNDER_REVIEW",
            "APPROVED",
            "REJECTED",
            "ISSUED",
            "COLLECTED",
          ].includes(application.status as string),
          timestamp: application.reviewStartedAt
            ? application.reviewStartedAt.toISOString()
            : null,
        });
      }
    }

    if (
      application.status === VisaStatus.APPROVED ||
      application.status === VisaStatus.ISSUED ||
      application.status === VisaStatus.COLLECTED
    ) {
      timeline.push({
        status: "APPROVED",
        label: "Approved",
        completed: true,
        timestamp: application.approvedAt
          ? application.approvedAt.toISOString()
          : null,
      });
    }

    if (
      application.status === VisaStatus.ISSUED ||
      application.status === VisaStatus.COLLECTED
    ) {
      timeline.push({
        status: "ISSUED",
        label: "Visa Issued",
        completed: true,
        timestamp: application.issuedAt
          ? application.issuedAt.toISOString()
          : null,
      });
    }

    if (application.status === VisaStatus.COLLECTED) {
      timeline.push({
        status: "COLLECTED",
        label: "Visa Collected",
        completed: true,
        timestamp: application.collectedAt
          ? application.collectedAt.toISOString()
          : null,
      });
    }

    if (application.status === VisaStatus.REJECTED) {
      timeline.push({
        status: "REJECTED",
        label: "Rejected",
        completed: true,
        timestamp: null,
      });
    }

    // Build document status array
    const required = getRequiredDocumentsForVisa();
    const documentStatusArray = required.map((requiredType) => {
      const doc = seafarerDocuments.find((d) => d.type === requiredType);
      return {
        type: requiredType,
        uploaded: !!doc,
        verified: doc?.verificationStatus === "VERIFIED",
      };
    });

    res.json({
      timeline,
      currentStatus: application.status,
      processingStatus,
      documentStatus: {
        isValid: documentValidation.isValid,
        missing: documentValidation.missing,
        unverified: documentValidation.unverified,
        documents: documentStatusArray,
      },
      nextSteps: getNextSteps(
        application.status,
        documentValidation,
        application.requiresBiometrics,
        application.biometricsCollected
      ),
    });
  } catch (error) {
    logger.error("Get visa application timeline error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Helper function to determine next steps
const getNextSteps = (
  currentStatus: VisaStatus,
  documentValidation: {
    isValid: boolean;
    missing: DocumentType[];
    unverified: DocumentType[];
  },
  requiresBiometrics: boolean,
  biometricsCollected: boolean
): string[] => {
  const steps: string[] = [];

  if (currentStatus === VisaStatus.DRAFT) {
    if (!documentValidation.isValid) {
      if (documentValidation.missing.length > 0) {
        steps.push(
          `Upload required documents: ${documentValidation.missing
            .map((t) => (t === DocumentType.PASSPORT ? "Passport" : "SRB"))
            .join(", ")}`
        );
      }
      if (documentValidation.unverified.length > 0) {
        steps.push(
          `Verify documents: ${documentValidation.unverified
            .map((t) => (t === DocumentType.PASSPORT ? "Passport" : "SRB"))
            .join(", ")}`
        );
      }
    } else {
      if (requiresBiometrics && !biometricsCollected) {
        steps.push("Schedule appointment for biometrics collection");
      } else {
        steps.push("Submit application to embassy");
      }
    }
  } else if (currentStatus === VisaStatus.BIOMETRICS_PENDING) {
    steps.push("Attend scheduled appointment for biometrics collection");
  } else if (currentStatus === VisaStatus.BIOMETRICS_COLLECTED) {
    steps.push("Submit application to embassy");
  } else if (currentStatus === VisaStatus.SUBMITTED_TO_EMBASSY) {
    steps.push("Wait for embassy processing (3 days)");
  } else if (currentStatus === VisaStatus.UNDER_REVIEW) {
    steps.push("Application is under embassy review");
  }

  return steps;
};
