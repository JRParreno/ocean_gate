import { Router } from 'express';
import {
  createVisaApplication,
  getVisaApplications,
  getVisaApplicationById,
  updateVisaApplication,
  uploadVisaDocument,
  submitToEmbassy,
  updateVisaStatus,
  updateVisaStatusByAgency,
  getVisaApplicationsBySeafarer,
  getMyVisaApplications,
  checkOngoingVisaApplication,
  getAvailableEmbassies,
  checkBiometricsStatus,
  checkVisaExpiration,
  getRequiredDocumentsStatus,
  getVisaApplicationTimeline,
} from '../controllers/visaController';
import { authenticate } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.use(authenticate);

// Visa application routes
router.post('/applications', createVisaApplication);
router.get('/applications', getVisaApplications);
router.get('/applications/:id', getVisaApplicationById);
router.put('/applications/:id', updateVisaApplication);
router.post('/applications/:id/documents', upload.single('document'), uploadVisaDocument);
router.post('/applications/:id/submit', submitToEmbassy);

// Visa status and tracking routes
router.get('/seafarer/:seafarerId/applications', getVisaApplicationsBySeafarer);
router.get('/seafarer/:seafarerId/ongoing-application', checkOngoingVisaApplication);
router.get('/seafarer/:seafarerId/biometrics-status', checkBiometricsStatus);
router.get('/seafarer/:seafarerId/visa-status', checkVisaExpiration);

// Seafarer's own visa applications
router.get('/my-applications', getMyVisaApplications);

// Application detail routes
router.get('/applications/:id/timeline', getVisaApplicationTimeline);
router.get('/applications/:id/required-documents', getRequiredDocumentsStatus);

// Embassy and utility routes
router.get('/embassies/available', getAvailableEmbassies);

// Embassy-specific routes (for updating visa status)
router.put('/applications/:id/status', updateVisaStatus);

// Manning agency pickup workflow routes
router.put('/applications/:id/pickup-status', updateVisaStatusByAgency);

export default router;

