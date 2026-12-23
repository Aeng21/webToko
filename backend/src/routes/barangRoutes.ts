import { Router } from 'express';
import BarangController from '../controllers/barangController.js';

const router = Router();

router.get('/', BarangController.getAll);
router.get('/:id/riwayat', BarangController.getRiwayat);
router.post('/', BarangController.create);
router.put('/:id', BarangController.update);
router.delete('/:id', BarangController.delete);

export default router;
