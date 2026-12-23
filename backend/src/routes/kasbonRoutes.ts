import { Router } from 'express';
import KasbonController from '../controllers/kasbonController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(requireAuth);

router.get('/pembeli', KasbonController.listPembeli);
router.get('/pembeli/:id', KasbonController.getDetail);
router.post('/pembeli', KasbonController.createPembeli);
router.put('/pembeli/:id', KasbonController.updatePembeli);
router.delete('/pembeli/:id', KasbonController.deletePembeli);

export default router;
