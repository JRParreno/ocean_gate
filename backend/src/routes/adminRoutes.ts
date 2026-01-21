import { Router } from 'express';
import {
  getDashboardStats,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  verifyUserEmail,
  getAllAgencies,
  getAgencyById,
  updateAgency,
  deleteAgency,
  verifyAgencyEmail,
  getAllEmbassies,
  getEmbassyById,
  updateEmbassy,
  deleteEmbassy,
  verifyEmbassyEmail,
  getAllDocuments,
  getDocumentById,
  verifyDocument,
  deleteDocument,
  getAllAdmins,
  getAdminById,
  createAdmin,
  updateAdmin,
  deleteAdmin,
  getAllEmploymentConfirmations,
  updateEmploymentStatus,
  generateReport,
  getAllReports,
  getReportById,
  getAuditLogs,
  getAllVisaApplications,
  getVisaApplicationById,
  deleteVisaApplication,
  restoreVisaApplication,
  permanentlyDeleteVisaApplication,
} from '../controllers/adminController';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '../generated/prisma/enums';

const router = Router();

router.use(authenticate);
router.use(authorize(UserRole.ADMIN));

// Dashboard
router.get('/dashboard/stats', getDashboardStats);

// User Management
router.get('/users', getAllUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.post('/users/:id/verify-email', verifyUserEmail);

// Agency Management
router.get('/agencies', getAllAgencies);
router.get('/agencies/:id', getAgencyById);
router.put('/agencies/:id', updateAgency);
router.delete('/agencies/:id', deleteAgency);
router.post('/agencies/:id/verify-email', verifyAgencyEmail);

// Embassy Management
router.get('/embassies', getAllEmbassies);
router.get('/embassies/:id', getEmbassyById);
router.put('/embassies/:id', updateEmbassy);
router.delete('/embassies/:id', deleteEmbassy);
router.post('/embassies/:id/verify-email', verifyEmbassyEmail);

// Document Management
router.get('/documents', getAllDocuments);
router.get('/documents/:id', getDocumentById);
router.put('/documents/:id/verify', verifyDocument);
router.delete('/documents/:id', deleteDocument);

// Admin Management
router.get('/admins', getAllAdmins);
router.get('/admins/:id', getAdminById);
router.post('/admins', createAdmin);
router.put('/admins/:id', updateAdmin);
router.delete('/admins/:id', deleteAdmin);

// Employment Management
router.get('/employment', getAllEmploymentConfirmations);
router.put('/employment/:id/status', updateEmploymentStatus);

// Reports
router.post('/reports/generate', generateReport);
router.get('/reports', getAllReports);
router.get('/reports/:id', getReportById);

// Audit Logs
router.get('/audit-logs', getAuditLogs);

// Visa Application Management
router.get('/visa-applications', getAllVisaApplications);
router.get('/visa-applications/:id', getVisaApplicationById);
router.delete('/visa-applications/:id', deleteVisaApplication);
router.post('/visa-applications/:id/restore', restoreVisaApplication);
router.delete('/visa-applications/:id/permanent', permanentlyDeleteVisaApplication);

export default router;

