import { Response } from "express";
import { AuthRequest } from "../middleware/auth";
import prisma from "../config/database";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import logger from "../utils/logger";
import { UserRole, VisaType } from "../generated/prisma/enums";
import { sendVerificationEmail } from "../utils/email";

/**
 * Generate a temporary password for embassy user
 */
const generateTemporaryPassword = (): string => {
  const length = 12;
  const charset =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@$!%*?&";
  const randomBytes = crypto.randomBytes(length);
  let password = "";
  for (let i = 0; i < length; i++) {
    password += charset[randomBytes[i] % charset.length];
  }
  return password;
};

/**
 * Generate embassy email based on country/name
 */
const generateEmbassyEmail = (country: string, name?: string): string => {
  const countrySlug = country
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
  const nameSlug = name
    ? name
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "")
    : "embassy";
  return `${countrySlug}-${nameSlug}@ocean-gate.local`;
};

/**
 * Auto-create embassy user when visa is submitted
 */
export const createEmbassyForVisa = async (
  country: string,
  embassyName?: string,
  supportedCountries?: string[],
  supportedVisaTypes?: VisaType[]
): Promise<{ embassy: any; password: string }> => {
  try {
    // Generate email
    const email = generateEmbassyEmail(country, embassyName || country);

    // Check if embassy already exists
    let embassy = await prisma.embassy.findUnique({ where: { email } });

    if (embassy) {
      // Generate temporary password for existing embassy (they need to reset it)
      const tempPassword = generateTemporaryPassword();
      return { embassy, password: tempPassword };
    }

    // Generate temporary password
    const tempPassword = generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    // Generate verification token
    const emailVerificationToken = crypto.randomBytes(32).toString("hex");

    // Create embassy
    embassy = await prisma.embassy.create({
      data: {
        email,
        passwordHash,
        name: embassyName || `${country} Embassy`,
        country,
        supportedCountries: supportedCountries || [country],
        supportedVisaTypes: supportedVisaTypes || Object.values(VisaType),
        emailVerified: true, // Auto-verify for system-created embassies
        emailVerificationToken,
      },
    });

    logger.info(
      `Embassy created automatically: ${email} for country ${country}`
    );

    return { embassy, password: tempPassword };
  } catch (error) {
    logger.error("Create embassy for visa error:", error);
    throw error;
  }
};

import { Request } from "express";

export const registerEmbassy = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      email,
      password,
      name,
      country,
      address,
      phone,
      supportedCountries,
      supportedVisaTypes,
    } = req.body;

    if (!email || !password || !name || !country) {
      res
        .status(400)
        .json({ error: "Email, password, name, and country are required" });
      return;
    }

    // Check if email already exists
    const existingEmbassy = await prisma.embassy.findUnique({
      where: { email },
    });
    if (existingEmbassy) {
      res.status(400).json({ error: "Embassy with this email already exists" });
      return;
    }

    // Check other tables for email
    const existingUser = await prisma.user.findUnique({ where: { email } });
    const existingAgency = await prisma.manningAgency.findUnique({
      where: { email },
    });
    const existingAdmin = await prisma.admin.findUnique({ where: { email } });

    if (existingUser || existingAgency || existingAdmin) {
      res.status(400).json({ error: "Email already registered" });
      return;
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Generate verification token
    const emailVerificationToken = crypto.randomBytes(32).toString("hex");

    // Create embassy
    const embassy = await prisma.embassy.create({
      data: {
        email,
        passwordHash,
        name,
        country,
        address,
        phone,
        supportedCountries: supportedCountries || [country],
        supportedVisaTypes: supportedVisaTypes || Object.values(VisaType),
        emailVerificationToken,
      },
    });

    // Send verification email (non-blocking - registration succeeds even if email fails)
    try {
      await sendVerificationEmail(email, emailVerificationToken, name);
      logger.info(`Verification email sent successfully to ${email}`);
    } catch (emailError) {
      logger.error("Failed to send verification email:", emailError);
      // Continue with registration even if email fails - email service can be configured later
      // The embassy account is still created and can be verified manually if needed
    }

    res.status(201).json({
      message:
        "Embassy registered successfully. A verification email has been sent to your email address (if email service is configured).",
      embassy: {
        id: embassy.id,
        email: embassy.email,
        name: embassy.name,
        country: embassy.country,
      },
    });
  } catch (error) {
    logger.error("Embassy registration error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getEmbassyApplications = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "EMBASSY") {
      res
        .status(403)
        .json({ error: "Only embassies can access this endpoint" });
      return;
    }

    const { status, page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {
      embassyId: req.userId,
    };

    if (status) {
      where.status = status;
    }

    const [applications, total] = await Promise.all([
      prisma.visaApplication.findMany({
        where,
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
              email: true,
            },
          },
          biometrics: true,
          appointmentSlot: true,
          documents: true,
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
    logger.error("Get embassy applications error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const processApplication = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "EMBASSY") {
      res
        .status(403)
        .json({ error: "Only embassies can process applications" });
      return;
    }

    const { id } = req.params;
    const { status, notes, rejectionReason } = req.body;

    const application = await prisma.visaApplication.findUnique({
      where: { id },
      include: {
        embassy: true,
        biometrics: true,
      },
    });

    if (!application) {
      res.status(404).json({ error: "Visa application not found" });
      return;
    }

    if (application.embassyId !== req.userId) {
      res
        .status(403)
        .json({
          error: "You can only process applications assigned to your embassy",
        });
      return;
    }

    // Validate required fields based on status
    if (status === "COMPLIANCE" && !notes) {
      res
        .status(400)
        .json({
          error: "Notes are required when marking application for compliance",
        });
      return;
    }

    if (status === "REJECTED" && !rejectionReason) {
      res
        .status(400)
        .json({
          error: "Rejection reason is required when rejecting an application",
        });
      return;
    }

    // Check if biometrics are required and collected before allowing certain status changes
    const statusesRequiringBiometrics = ["APPROVED", "ISSUED", "UNDER_REVIEW"];
    if (
      statusesRequiringBiometrics.includes(status) &&
      application.requiresBiometrics
    ) {
      if (!application.biometricsCollected || !application.biometricsId) {
        res.status(400).json({
          error:
            "Biometrics must be collected and uploaded before the application can be " +
            (status === "APPROVED"
              ? "approved"
              : status === "ISSUED"
              ? "issued"
              : "reviewed") +
            ". Please upload biometrics first.",
        });
        return;
      }
    }

    const updateData: any = {
      status,
    };

    // Store notes for COMPLIANCE status
    if (status === "COMPLIANCE") {
      updateData.notes = notes;
    } else if (notes) {
      // Allow notes for other statuses too
      updateData.notes = notes;
    }

    if (status === "APPROVED") {
      updateData.approvedAt = new Date();
    } else if (status === "REJECTED") {
      updateData.rejectionReason = rejectionReason;
    } else if (status === "ISSUED") {
      updateData.issuedAt = new Date();
    } else if (status === "READY_FOR_PICKUP") {
      // Mark as ready for pickup - can be set after APPROVED or ISSUED
      if (!application.approvedAt && !application.issuedAt) {
        res.status(400).json({
          error: "Application must be approved or issued before marking as ready for pickup",
        });
        return;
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
    });

    res.json({
      message: "Application processed successfully",
      application: updatedApplication,
    });
  } catch (error) {
    logger.error("Process application error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
