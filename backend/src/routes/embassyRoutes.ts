import { Router } from 'express';
import {
  registerEmbassy,
  getEmbassyApplications,
  processApplication,
} from '../controllers/embassyController';
import {
  getEmbassyAppointments,
  createAppointmentSlot,
  updateAppointmentStatus,
} from '../controllers/appointmentController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Public route for embassy registration
router.post('/register', registerEmbassy);

// Protected routes
router.use(authenticate);

// Application routes
router.get('/applications', getEmbassyApplications);
router.put('/applications/:id/process', processApplication);

// Appointment routes
router.get('/appointments', getEmbassyAppointments);
router.post('/appointments', createAppointmentSlot);
router.put('/appointments/:id/status', updateAppointmentStatus);

export default router;

