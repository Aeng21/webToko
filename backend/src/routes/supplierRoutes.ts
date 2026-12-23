import { Router } from 'express';
import SupplierController from '../controllers/supplierController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();
router.use(requireAuth);

router.get('/', SupplierController.list);
router.get('/:id', SupplierController.getDetail);
router.post('/', SupplierController.create);
router.put('/:id', SupplierController.update);
router.delete('/:id', SupplierController.delete);

export default router;
