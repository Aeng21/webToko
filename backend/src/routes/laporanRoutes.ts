import { Router } from 'express';
import LaporanController from '../controllers/laporanController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(requireAuth);

router.get('/', LaporanController.get);
router.get('/ekspor', LaporanController.ekspor);

export default router;
