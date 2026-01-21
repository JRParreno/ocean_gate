import { Router } from "express";
import {
  collectBiometrics,
  getBiometricsBySeafarer,
  checkBiometricsExpiration,
  updateBiometrics,
  uploadBiometricsForVisa,
} from "../controllers/biometricsController";
import { authenticate } from "../middleware/auth";
import { biometricsUpload, biometricsFileUpload } from "../middleware/upload";

const router = Router();

router.use(authenticate);

// Use multer fields to accept multiple image files (photo, signature, fingerprint)
const biometricsFields = biometricsUpload.fields([
  { name: "photo", maxCount: 1 },
  { name: "signature", maxCount: 1 },
  { name: "fingerprint", maxCount: 1 },
]);

// Use multer fields to accept multiple files (images or PDFs) for embassy uploads
const biometricsFileFields = biometricsFileUpload.fields([
  { name: "photo", maxCount: 1 },
  { name: "signature", maxCount: 1 },
  { name: "fingerprint", maxCount: 1 },
]);

router.post("/collect", biometricsFields, collectBiometrics);
router.get("/seafarer/:seafarerId", getBiometricsBySeafarer);
router.get("/seafarer/:seafarerId/status", checkBiometricsExpiration);
router.put("/seafarer/:seafarerId", biometricsFields, updateBiometrics);
router.post(
  "/visa/:visaApplicationId/upload",
  biometricsFileFields,
  uploadBiometricsForVisa
);

export default router;
