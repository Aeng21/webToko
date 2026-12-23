import { Router } from 'express';
import ImporQrisController from '../controllers/imporQrisController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { uploadCsv } from '../middlewares/uploadMiddleware.js';

const router = Router();
router.use(requireAuth);

router.post('/preview', uploadCsv.single('file'), ImporQrisController.preview);
router.post('/execute', uploadCsv.single('file'), ImporQrisController.execute);

export default router;
