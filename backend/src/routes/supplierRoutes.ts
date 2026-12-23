import { Router } from 'express';
import SupplierController from '../controllers/supplierController.js';

const router = Router();

router.get('/', SupplierController.getAll);
router.get('/:id/riwayat', SupplierController.getRiwayat);
router.post('/', SupplierController.create);
router.put('/:id', SupplierController.update);
router.delete('/:id', SupplierController.delete);

export default router;
