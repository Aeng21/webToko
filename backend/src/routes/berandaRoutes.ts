import { Router } from 'express';
import BerandaController from '../controllers/berandaController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(requireAuth);

router.get('/', BerandaController.getRingkasan);

export default router;
