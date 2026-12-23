import { Router } from 'express';
import StokOpnameController from '../controllers/stokOpnameController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(requireAuth);

router.get('/', StokOpnameController.getRingkasan);
router.post('/', StokOpnameController.create);
router.delete('/:id', StokOpnameController.delete);

export default router;
