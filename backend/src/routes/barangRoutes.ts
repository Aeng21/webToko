import { Router } from 'express';
import BarangController from '../controllers/barangController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { uploadCsv } from '../middlewares/uploadMiddleware.js';

const router = Router();
router.use(requireAuth);

router.get('/', BarangController.list);
router.get('/kategori', BarangController.listKategori);
router.post('/impor-csv', uploadCsv.single('file'), BarangController.importCsv);
router.get('/:id', BarangController.getDetail);
router.post('/', BarangController.create);
router.put('/:id', BarangController.update);
router.delete('/:id', BarangController.delete);

export default router;
