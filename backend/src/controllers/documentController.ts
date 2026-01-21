import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { DocumentType } from '../generated/prisma/enums';
import logger from '../utils/logger';

export const uploadDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      res.status(400).json({ error: 'No files uploaded' });
      return;
    }

    const files = req.files as Express.Multer.File[];
    const { documentTypes } = req.body;
    const types = Array.isArray(documentTypes) ? documentTypes : [documentTypes];

    if (files.length !== types.length) {
      res.status(400).json({ error: 'Number of files must match number of document types' });
      return;
    }

    const documents = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const docType = types[i] as DocumentType;

      // Validate document type
      const validTypes = Object.values(DocumentType) as string[];
      if (!validTypes.includes(docType)) {
        res.status(400).json({ error: `Invalid document type: ${docType}` });
        return;
      }

      // Auto-verify Passport, Seafarer's Record Book, and Passport Picture documents
      const autoVerifyTypes = ['PASSPORT', 'SEAFARERS_RECORD_BOOK', 'PASSPORT_PICTURE'];
      const isAutoVerified = autoVerifyTypes.includes(docType);

      let documentData: any = {
        type: docType,
        fileName: file.originalname,
        filePath: file.path,
        fileSize: file.size,
        mimeType: file.mimetype,
        verificationStatus: isAutoVerified ? 'VERIFIED' : 'PENDING',
        verifiedAt: isAutoVerified ? new Date() : undefined,
      };

      if (req.userRole === 'SEAFARER' && req.userId) {
        documentData.userId = req.userId;
      } else if (req.userRole === 'MANNING_AGENCY' && req.userId) {
        // For manning agencies, check if they're uploading for a seafarer
        const { seafarerId } = req.body;
        if (seafarerId) {
          // Verify the seafarer exists and the agency has permission
          const seafarer = await prisma.user.findUnique({
            where: { id: seafarerId },
            include: { currentEmployer: true },
          });
          
          if (!seafarer) {
            res.status(404).json({ error: 'Seafarer not found' });
            return;
          }
          
          // Allow if agency is current employer or has employment confirmation
          const hasPermission = 
            seafarer.currentEmployerId === req.userId ||
            (await prisma.employmentConfirmation.findUnique({
              where: {
                seafarerId_agencyId: {
                  seafarerId: seafarer.id,
                  agencyId: req.userId!,
                },
              },
            })) !== null;
          
          if (!hasPermission) {
            res.status(403).json({ error: 'You do not have permission to upload documents for this seafarer' });
            return;
          }
          
          documentData.userId = seafarerId;
        } else {
          documentData.agencyId = req.userId;
        }
      }

      const document = await prisma.document.create({
        data: documentData,
      });

      documents.push(document);
    }

    res.status(201).json({
      message: 'Documents uploaded successfully',
      documents,
    });
  } catch (error) {
    logger.error('Document upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getMyDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    let documents;

    if (req.userRole === 'SEAFARER' && req.userId) {
      documents = await prisma.document.findMany({
        where: { userId: req.userId },
        orderBy: { uploadedAt: 'desc' },
      });
    } else if (req.userRole === 'MANNING_AGENCY' && req.userId) {
      documents = await prisma.document.findMany({
        where: { agencyId: req.userId },
        orderBy: { uploadedAt: 'desc' },
      });
    } else {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    res.json({ documents });
  } catch (error) {
    logger.error('Get documents error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

