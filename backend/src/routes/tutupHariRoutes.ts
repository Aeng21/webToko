import { Router } from 'express';
import TutupHariController from '../controllers/tutupHariController.js';

const router = Router();

router.get('/:tanggal', TutupHariController.get);
router.post('/:tanggal/hitung', TutupHariController.hitung);
router.put('/:tanggal', TutupHariController.simpan);

export default router;
