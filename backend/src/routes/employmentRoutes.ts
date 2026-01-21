import { Router } from 'express';
import { confirmEmployment, getSeafarerByUniqueId, uploadDocumentForSeafarer, updateSeafarerRank, getAgencySeafarers, getAgencySeafarersStats, hireSeafarerFromVisaApplication, getMyEmploymentHistory } from '../controllers/employmentController';
import { authenticate } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.use(authenticate);

router.get('/my-history', getMyEmploymentHistory);
router.post('/confirm', confirmEmployment);
router.post('/visa-application/:visaApplicationId/hire', hireSeafarerFromVisaApplication);
router.get('/seafarer/:uniqueId', getSeafarerByUniqueId);
router.post('/seafarer/:uniqueId/upload-document', upload.single('document'), uploadDocumentForSeafarer);
router.put('/seafarer/:uniqueId/rank', updateSeafarerRank);
router.get('/seafarers', getAgencySeafarers);
router.get('/seafarers/stats', getAgencySeafarersStats);

export default router;

