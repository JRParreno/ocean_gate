import { Router } from 'express';
import { uploadDocuments, getMyDocuments } from '../controllers/documentController';
import { authenticate } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.use(authenticate);

router.post('/upload', upload.array('documents', 10), uploadDocuments);
router.get('/my-documents', getMyDocuments);

export default router;

