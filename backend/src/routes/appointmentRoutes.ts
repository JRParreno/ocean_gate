import { Router } from 'express';
import {
  getAvailableAppointments,
  bookAppointment,
  cancelAppointment,
  getAppointmentById,
} from '../controllers/appointmentController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/available', getAvailableAppointments);
router.post('/book', bookAppointment);
router.put('/:id/cancel', cancelAppointment);
router.get('/:id', getAppointmentById);

export default router;

