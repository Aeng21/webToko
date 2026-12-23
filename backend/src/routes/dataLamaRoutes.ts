import { Router } from 'express';
import DataLamaController from '../controllers/dataLamaController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(requireAuth);

router.get('/', DataLamaController.list);
router.post('/batch', DataLamaController.createBatch);
router.delete('/:id', DataLamaController.delete);

export default router;
