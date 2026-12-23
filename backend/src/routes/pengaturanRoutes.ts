import { Router } from 'express';
import PengaturanController from '../controllers/pengaturanController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(requireAuth);

router.get('/', PengaturanController.get);
router.put('/', PengaturanController.update);

export default router;
