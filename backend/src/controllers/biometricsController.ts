import { Response } from "express";
import { AuthRequest } from "../middleware/auth";
import prisma from "../config/database";
import logger from "../utils/logger";
import {
  calculateBiometricsExpiration,
  getBiometricsStatus,
} from "../utils/biometricsExpiration";

export const collectBiometrics = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "MANNING_AGENCY") {
      res
        .status(403)
        .json({ error: "Only manning agencies can collect biometrics" });
      return;
    }

    const { seafarerId } = req.body;

    if (!seafarerId) {
      res.status(400).json({ error: "Seafarer ID is required" });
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

    // Handle file uploads
    const files = req.files as
      | { [fieldname: string]: Express.Multer.File[] }
      | undefined;

    let photoPath: string | null = null;
    let signaturePath: string | null = null;
    let fingerprintData: string | null = null;

    // Extract file paths from uploaded files
    if (files) {
      if (files.photo && files.photo[0]) {
        photoPath = files.photo[0].path;
      }
      if (files.signature && files.signature[0]) {
        signaturePath = files.signature[0].path;
      }
      if (files.fingerprint && files.fingerprint[0]) {
        fingerprintData = files.fingerprint[0].path;
      }
    }

    // Also accept paths/Base64 from body (for backward compatibility or direct data)
    if (!photoPath && req.body.photoPath) {
      photoPath = req.body.photoPath;
    }
    if (!signaturePath && req.body.signaturePath) {
      signaturePath = req.body.signaturePath;
    }
    if (!fingerprintData && req.body.fingerprintData) {
      fingerprintData = req.body.fingerprintData;
    }

    // At least one biometric data should be provided
    if (!photoPath && !signaturePath && !fingerprintData) {
      res
        .status(400)
        .json({
          error:
            "At least one biometric data (photo, signature, or fingerprint) is required",
        });
      return;
    }

    const collectedAt = new Date();
    const expiresAt = calculateBiometricsExpiration(collectedAt);

    // Upsert biometrics (one per seafarer)
    const biometrics = await prisma.biometrics.upsert({
      where: { seafarerId },
      update: {
        fingerprintData: fingerprintData || undefined,
        photoPath: photoPath || undefined,
        signaturePath: signaturePath || undefined,
        collectedAt,
        expiresAt,
        collectedBy: req.userId,
        isExpired: false,
      },
      create: {
        seafarerId,
        fingerprintData: fingerprintData || null,
        photoPath: photoPath || null,
        signaturePath: signaturePath || null,
        collectedAt,
        expiresAt,
        collectedBy: req.userId,
        isExpired: false,
      },
    });

    res.status(201).json({
      message: "Biometrics collected successfully",
      biometrics: {
        ...biometrics,
        status: getBiometricsStatus(biometrics.expiresAt),
      },
    });
  } catch (error) {
    logger.error("Collect biometrics error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getBiometricsBySeafarer = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (
      req.userRole !== "MANNING_AGENCY" &&
      req.userRole !== "EMBASSY" &&
      req.userRole !== "ADMIN"
    ) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }

    const { seafarerId } = req.params;

    const biometrics = await prisma.biometrics.findUnique({
      where: { seafarerId },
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
      },
    });

    if (!biometrics) {
      res.status(404).json({ error: "Biometrics not found for this seafarer" });
      return;
    }

    res.json({
      biometrics: {
        ...biometrics,
        status: getBiometricsStatus(biometrics.expiresAt),
      },
    });
  } catch (error) {
    logger.error("Get biometrics error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const checkBiometricsExpiration = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "MANNING_AGENCY" && req.userRole !== "ADMIN") {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }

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
    logger.error("Check biometrics expiration error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const uploadBiometricsForVisa = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "EMBASSY") {
      res
        .status(403)
        .json({
          error: "Only embassies can upload biometrics for visa applications",
        });
      return;
    }

    const { visaApplicationId } = req.params;
    const { seafarerId } = req.body;

    if (!seafarerId) {
      res.status(400).json({ error: "Seafarer ID is required" });
      return;
    }

    // Verify visa application exists and belongs to this embassy
    const visaApplication = await prisma.visaApplication.findUnique({
      where: { id: visaApplicationId },
    });

    if (!visaApplication) {
      res.status(404).json({ error: "Visa application not found" });
      return;
    }

    if (visaApplication.embassyId !== req.userId) {
      res
        .status(403)
        .json({
          error:
            "Access denied. This visa application does not belong to your embassy.",
        });
      return;
    }

    if (visaApplication.seafarerId !== seafarerId) {
      res
        .status(400)
        .json({ error: "Seafarer ID does not match the visa application" });
      return;
    }

    // Handle file uploads
    const files = req.files as
      | { [fieldname: string]: Express.Multer.File[] }
      | undefined;

    let photoPath: string | null = null;
    let signaturePath: string | null = null;
    let fingerprintData: string | null = null;

    // Extract file paths from uploaded files
    if (files) {
      if (files.photo && files.photo[0]) {
        photoPath = files.photo[0].path;
      }
      if (files.signature && files.signature[0]) {
        signaturePath = files.signature[0].path;
      }
      if (files.fingerprint && files.fingerprint[0]) {
        fingerprintData = files.fingerprint[0].path;
      }
    }

    // At least one biometric file should be provided
    if (!photoPath && !signaturePath && !fingerprintData) {
      res
        .status(400)
        .json({
          error:
            "At least one biometric file (photo, signature, or fingerprint) is required",
        });
      return;
    }

    const collectedAt = new Date();
    const expiresAt = calculateBiometricsExpiration(collectedAt);

    // Upsert biometrics (one per seafarer)
    const biometrics = await prisma.biometrics.upsert({
      where: { seafarerId },
      update: {
        fingerprintData: fingerprintData || undefined,
        photoPath: photoPath || undefined,
        signaturePath: signaturePath || undefined,
        collectedAt,
        expiresAt,
        collectedBy: req.userId,
        isExpired: false,
      },
      create: {
        seafarerId,
        fingerprintData: fingerprintData || null,
        photoPath: photoPath || null,
        signaturePath: signaturePath || null,
        collectedAt,
        expiresAt,
        collectedBy: req.userId,
        isExpired: false,
      },
    });

    // Link biometrics to visa application and update status
    // If status is BIOMETRICS_PENDING, update to BIOMETRICS_COLLECTED
    const updateData: any = {
      biometricsId: biometrics.id,
      biometricsCollected: true,
    };
    
    if (visaApplication.status === 'BIOMETRICS_PENDING') {
      updateData.status = 'BIOMETRICS_COLLECTED';
    }

    await prisma.visaApplication.update({
      where: { id: visaApplicationId },
      data: updateData,
    });

    res.status(201).json({
      message: "Biometrics uploaded successfully",
      biometrics: {
        ...biometrics,
        status: getBiometricsStatus(biometrics.expiresAt),
      },
    });
  } catch (error) {
    logger.error("Upload biometrics for visa error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateBiometrics = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (req.userRole !== "MANNING_AGENCY") {
      res
        .status(403)
        .json({ error: "Only manning agencies can update biometrics" });
      return;
    }

    const { seafarerId } = req.params;

    // Check if biometrics exist
    const existingBiometrics = await prisma.biometrics.findUnique({
      where: { seafarerId },
    });

    if (!existingBiometrics) {
      res
        .status(404)
        .json({
          error:
            "Biometrics not found. Use collect endpoint to create new biometrics.",
        });
      return;
    }

    // Handle file uploads
    const files = req.files as
      | { [fieldname: string]: Express.Multer.File[] }
      | undefined;

    let photoPath: string | undefined = undefined;
    let signaturePath: string | undefined = undefined;
    let fingerprintData: string | undefined = undefined;

    // Extract file paths from uploaded files
    if (files) {
      if (files.photo && files.photo[0]) {
        photoPath = files.photo[0].path;
      }
      if (files.signature && files.signature[0]) {
        signaturePath = files.signature[0].path;
      }
      if (files.fingerprint && files.fingerprint[0]) {
        fingerprintData = files.fingerprint[0].path;
      }
    }

    // Also accept paths/Base64 from body (for backward compatibility)
    if (!photoPath && req.body.photoPath) {
      photoPath = req.body.photoPath;
    }
    if (!signaturePath && req.body.signaturePath) {
      signaturePath = req.body.signaturePath;
    }
    if (!fingerprintData && req.body.fingerprintData) {
      fingerprintData = req.body.fingerprintData;
    }

    const collectedAt = new Date();
    const expiresAt = calculateBiometricsExpiration(collectedAt);

    const updatedBiometrics = await prisma.biometrics.update({
      where: { seafarerId },
      data: {
        fingerprintData:
          fingerprintData !== undefined
            ? fingerprintData
            : existingBiometrics.fingerprintData,
        photoPath:
          photoPath !== undefined ? photoPath : existingBiometrics.photoPath,
        signaturePath:
          signaturePath !== undefined
            ? signaturePath
            : existingBiometrics.signaturePath,
        collectedAt,
        expiresAt,
        collectedBy: req.userId,
        isExpired: false,
      },
    });

    res.json({
      message: "Biometrics updated successfully",
      biometrics: {
        ...updatedBiometrics,
        status: getBiometricsStatus(updatedBiometrics.expiresAt),
      },
    });
  } catch (error) {
    logger.error("Update biometrics error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
