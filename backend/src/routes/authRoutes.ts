import { Router } from 'express';
import {
  registerSeafarer,
  registerManningAgency,
  login,
  verifyEmail,
  updateProfile,
  getProfile,
  validateSeafarerRegistration,
  validateAgencyRegistration,
  validateLogin,
} from '../controllers/authController';
import { upload } from '../middleware/upload';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/register/seafarer', validateSeafarerRegistration, registerSeafarer);
router.post(
  '/register/agency',
  upload.fields([
    { name: 'dmwCertificate', maxCount: 1 },
    { name: 'secCertificate', maxCount: 1 },
  ]),
  validateAgencyRegistration,
  registerManningAgency
);
router.post('/login', validateLogin, login);
router.get('/verify-email', verifyEmail);

// Protected routes for seafarer profile
router.use(authenticate);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

export default router;

