import { Router } from 'express';
import KejadianController from '../controllers/kejadianController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { uploadNota } from '../middlewares/uploadMiddleware.js';

const router = Router();
router.use(requireAuth);

router.get('/aturan', KejadianController.getAturan);
router.get('/', KejadianController.list);
router.get('/:id', KejadianController.getById);
router.post('/', uploadNota.single('foto_nota'), KejadianController.create);
router.put('/:id', uploadNota.single('foto_nota'), KejadianController.update);
router.delete('/:id', KejadianController.delete);

export default router;
