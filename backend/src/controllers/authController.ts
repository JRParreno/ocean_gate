import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import crypto from 'crypto';
import prisma from '../config/database';
import { sendVerificationEmail } from '../utils/email';
import { generateUniqueId } from '../utils/generateUniqueId';
import logger from '../utils/logger';
import { UserRole, DocumentType } from '../generated/prisma/enums';
import { AuthRequest } from '../middleware/auth';

export const registerSeafarer = async (req: Request, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { email, password, firstName, middleName, lastName, birthday, address, rank } = req.body;

    // Validate email uniqueness BEFORE any database operations
    // Check if email exists in User table
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(400).json({ error: 'Email already registered' });
      return;
    }

    // Check if email exists in ManningAgency table
    const existingAgency = await prisma.manningAgency.findUnique({ where: { email } });
    if (existingAgency) {
      res.status(400).json({ error: 'Email already registered' });
      return;
    }

    // Check if email exists in Admin table
    const existingAdmin = await prisma.admin.findUnique({ where: { email } });
    if (existingAdmin) {
      res.status(400).json({ error: 'Email already registered' });
      return;
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Generate unique ID
    const uniqueId = generateUniqueId();

    // Generate verification token
    const emailVerificationToken = crypto.randomBytes(32).toString('hex');

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        middleName,
        lastName,
        birthday: birthday ? new Date(birthday) : null,
        address,
        uniqueId,
        emailVerificationToken,
        rank: rank || 'CADETS', // Default to CADETS if not provided
      },
    });

    // Send verification email
    try {
      const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ') || email;
      await sendVerificationEmail(email, emailVerificationToken, fullName);
    } catch (emailError) {
      logger.error('Failed to send verification email:', emailError);
      // Continue even if email fails
    }

    res.status(201).json({
      message: 'Registration successful. Please check your email to verify your account.',
      userId: user.id,
      uniqueId: user.uniqueId,
    });
  } catch (error) {
    logger.error('Registration error:', error);
    
    // Handle Prisma unique constraint errors
    if (error && typeof error === 'object' && 'code' in error) {
      const prismaError = error as { code: string; meta?: { target?: string[] } };
      if (prismaError.code === 'P2002') {
        const target = prismaError.meta?.target;
        if (target?.includes('email')) {
          res.status(400).json({ error: 'Email already registered' });
          return;
        }
        if (target?.includes('uniqueId')) {
          res.status(500).json({ error: 'Failed to generate unique ID. Please try again.' });
          return;
        }
      }
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const registerManningAgency = async (req: Request, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { email, password, agencyCode, companyName } = req.body;

    // Validate email and agency code uniqueness BEFORE any database operations
    // Check if email exists in ManningAgency table
    const existingAgency = await prisma.manningAgency.findUnique({ where: { email } });
    if (existingAgency) {
      res.status(400).json({ error: 'Email already registered' });
      return;
    }

    // Check if email exists in User table (seafarers)
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(400).json({ error: 'Email already registered' });
      return;
    }

    // Check if email exists in Admin table
    const existingAdmin = await prisma.admin.findUnique({ where: { email } });
    if (existingAdmin) {
      res.status(400).json({ error: 'Email already registered' });
      return;
    }

    // Check if email exists in Embassy table
    const existingEmbassy = await prisma.embassy.findUnique({ where: { email } });
    if (existingEmbassy) {
      res.status(400).json({ error: 'Email already registered' });
      return;
    }

    // Check if agency code exists (must be unique)
    const existingCode = await prisma.manningAgency.findUnique({ where: { agencyCode } });
    if (existingCode) {
      res.status(400).json({ error: 'Agency code already exists' });
      return;
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Generate verification token
    const emailVerificationToken = crypto.randomBytes(32).toString('hex');

    // Create agency (only after all validations pass)
    const agency = await prisma.manningAgency.create({
      data: {
        email,
        passwordHash,
        agencyCode,
        companyName,
        emailVerificationToken,
      },
    });

    // Handle document uploads if provided
    // req.files is an object with field names as keys when using upload.fields()
    if (req.files) {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      
      // Get files from the fields object
      const dmwFiles = files['dmwCertificate'];
      const secFiles = files['secCertificate'];
      
      const dmwFile = dmwFiles && dmwFiles.length > 0 ? dmwFiles[0] : null;
      const secFile = secFiles && secFiles.length > 0 ? secFiles[0] : null;

      if (dmwFile) {
        await prisma.document.create({
          data: {
            agencyId: agency.id,
            type: DocumentType.DMW_CERTIFICATE,
            fileName: dmwFile.originalname,
            filePath: dmwFile.path,
            fileSize: dmwFile.size,
            mimeType: dmwFile.mimetype,
          },
        });
      }

      if (secFile) {
        await prisma.document.create({
          data: {
            agencyId: agency.id,
            type: DocumentType.SEC_CERTIFICATE,
            fileName: secFile.originalname,
            filePath: secFile.path,
            fileSize: secFile.size,
            mimeType: secFile.mimetype,
          },
        });
      }
    }

    // Send verification email
    try {
      await sendVerificationEmail(email, emailVerificationToken, companyName);
    } catch (emailError) {
      logger.error('Failed to send verification email:', emailError);
      // Continue even if email fails
    }

    res.status(201).json({
      message: 'Registration successful. Please check your email to verify your account.',
      agencyId: agency.id,
    });
  } catch (error) {
    logger.error('Agency registration error:', error);
    
    // Handle Prisma unique constraint errors
    if (error && typeof error === 'object' && 'code' in error) {
      const prismaError = error as { code: string; meta?: { target?: string[] } };
      if (prismaError.code === 'P2002') {
        const target = prismaError.meta?.target;
        if (target?.includes('email')) {
          res.status(400).json({ error: 'Email already registered' });
          return;
        }
        if (target?.includes('agencyCode')) {
          res.status(400).json({ error: 'Agency code already exists' });
          return;
        }
      }
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { email, password } = req.body;

    // Try to find user (seafarer)
    let user = await prisma.user.findUnique({ where: { email } });
    let role = UserRole.SEAFARER;

    // If not found, try manning agency
    if (!user) {
      const agency = await prisma.manningAgency.findUnique({ where: { email } });
      if (agency) {
        const isPasswordValid = await bcrypt.compare(password, agency.passwordHash);
        if (!isPasswordValid) {
          res.status(401).json({ error: 'Invalid credentials' });
          return;
        }

        if (!agency.emailVerified) {
          res.status(403).json({ error: 'Please verify your email before logging in' });
          return;
        }

        const jwtSecret = process.env.JWT_SECRET || 'default-secret-change-in-production';
        const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
        const token = jwt.sign(
          { userId: agency.id, role: UserRole.MANNING_AGENCY, email: agency.email },
          jwtSecret,
          { expiresIn } as SignOptions
        );

        res.json({
          token,
          user: {
            id: agency.id,
            email: agency.email,
            role: UserRole.MANNING_AGENCY,
            agencyCode: agency.agencyCode,
            companyName: agency.companyName,
          },
        });
        return;
      }

      // Try admin
      const admin = await prisma.admin.findUnique({ where: { email } });
      if (admin) {
        const isPasswordValid = await bcrypt.compare(password, admin.passwordHash);
        if (!isPasswordValid) {
          res.status(401).json({ error: 'Invalid credentials' });
          return;
        }

        const jwtSecret = process.env.JWT_SECRET || 'default-secret-change-in-production';
        const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
        const token = jwt.sign(
          { userId: admin.id, role: UserRole.ADMIN, email: admin.email },
          jwtSecret,
          { expiresIn } as SignOptions
        );

        res.json({
          token,
          user: {
            id: admin.id,
            email: admin.email,
            role: UserRole.ADMIN,
            name: admin.name,
            isSuperAdmin: admin.isSuperAdmin,
          },
        });
        return;
      }

      // Try embassy
      const embassy = await prisma.embassy.findUnique({ where: { email } });
      if (embassy) {
        const isPasswordValid = await bcrypt.compare(password, embassy.passwordHash);
        if (!isPasswordValid) {
          res.status(401).json({ error: 'Invalid credentials' });
          return;
        }

        if (!embassy.emailVerified) {
          res.status(403).json({ error: 'Please verify your email before logging in' });
          return;
        }

        const jwtSecret = process.env.JWT_SECRET || 'default-secret-change-in-production';
        const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
        const token = jwt.sign(
          { userId: embassy.id, role: UserRole.EMBASSY, email: embassy.email },
          jwtSecret,
          { expiresIn } as SignOptions
        );

        res.json({
          token,
          user: {
            id: embassy.id,
            email: embassy.email,
            role: UserRole.EMBASSY,
            name: embassy.name,
            country: embassy.country,
          },
        });
        return;
      }

      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    // Verify password for seafarer
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    if (!user.emailVerified) {
      res.status(403).json({ error: 'Please verify your email before logging in' });
      return;
    }

    const jwtSecret = process.env.JWT_SECRET || 'default-secret-change-in-production';
    const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
    const token = jwt.sign(
      { userId: user.id, role: user.role, email: user.email },
      jwtSecret,
      { expiresIn } as SignOptions
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: [user.firstName, user.middleName, user.lastName].filter(Boolean).join(' ') || user.firstName || user.email,
        uniqueId: user.uniqueId,
        employmentStatus: user.employmentStatus,
      },
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token } = req.query;

    if (!token || typeof token !== 'string') {
      res.status(400).json({ error: 'Verification token required' });
      return;
    }

    // Try to find user
    let user = await prisma.user.findFirst({
      where: { emailVerificationToken: token },
    });

    if (user) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          emailVerified: true,
          emailVerificationToken: null,
        },
      });

      res.json({ message: 'Email verified successfully' });
      return;
    }

    // Try manning agency
    const agency = await prisma.manningAgency.findFirst({
      where: { emailVerificationToken: token },
    });

    if (agency) {
      await prisma.manningAgency.update({
        where: { id: agency.id },
        data: {
          emailVerified: true,
          emailVerificationToken: null,
        },
      });

      res.json({ message: 'Email verified successfully' });
      return;
    }

    res.status(400).json({ error: 'Invalid or expired verification token' });
  } catch (error) {
    logger.error('Email verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Validation rules
export const validateSeafarerRegistration = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/),
  body('firstName').optional().trim().notEmpty(),
  body('middleName').optional().trim().notEmpty(),
  body('lastName').optional().trim().notEmpty(),
  body('birthday').optional().isISO8601(),
  body('address').optional().trim(),
  body('rank').optional().isIn(['CADETS', 'MESSMAN', 'GALLEY', 'MOTORMAN']),
];

export const validateAgencyRegistration = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/),
  body('agencyCode').trim().notEmpty(),
  body('companyName').trim().notEmpty(),
];

export const validateLogin = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
];

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== UserRole.SEAFARER || !req.userId) {
      res.status(403).json({ error: 'Only seafarers can update their profile' });
      return;
    }

    const {
      firstName,
      middleName,
      lastName,
      birthday,
      address,
      seamanBookNumber,
      seamanBookIssueDate,
      seamanBookExpiryDate,
      seamanBookIssuingAuthority,
      educationalBackground,
      rank,
    } = req.body;

    const updateData: any = {};
    if (firstName !== undefined) updateData.firstName = firstName;
    if (middleName !== undefined) updateData.middleName = middleName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (birthday !== undefined) updateData.birthday = birthday ? new Date(birthday) : null;
    if (address !== undefined) updateData.address = address;
    if (seamanBookNumber !== undefined) updateData.seamanBookNumber = seamanBookNumber;
    if (seamanBookIssueDate !== undefined) updateData.seamanBookIssueDate = seamanBookIssueDate ? new Date(seamanBookIssueDate) : null;
    if (seamanBookExpiryDate !== undefined) updateData.seamanBookExpiryDate = seamanBookExpiryDate ? new Date(seamanBookExpiryDate) : null;
    if (seamanBookIssuingAuthority !== undefined) updateData.seamanBookIssuingAuthority = seamanBookIssuingAuthority;
    if (educationalBackground !== undefined) updateData.educationalBackground = educationalBackground;
    if (rank !== undefined) updateData.rank = rank;

    const updatedUser = await prisma.user.update({
      where: { id: req.userId },
      data: updateData,
    });

    // Remove sensitive fields
    const { passwordHash, emailVerificationToken, ...safeUser } = updatedUser;

    res.json({
      message: 'Profile updated successfully',
      user: safeUser,
    });
  } catch (error) {
    logger.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.userRole !== UserRole.SEAFARER || !req.userId) {
      res.status(403).json({ error: 'Only seafarers can access their profile' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        documents: {
          orderBy: { uploadedAt: 'desc' },
        },
      },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Remove sensitive fields
    const { passwordHash, emailVerificationToken, ...safeUser } = user;

    res.json({ user: safeUser });
  } catch (error) {
    logger.error('Get profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

