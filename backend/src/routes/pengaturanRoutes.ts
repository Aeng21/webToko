import { Router } from 'express';
import PengaturanController from '../controllers/pengaturanController.js';

const router = Router();

router.get('/', PengaturanController.get);
router.put('/', PengaturanController.simpan);

export default router;
