import { Router } from 'express';
import TutupHariController from '../controllers/tutupHariController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(requireAuth);

router.get('/', TutupHariController.getByTanggal);
router.post('/', TutupHariController.save);

export default router;
