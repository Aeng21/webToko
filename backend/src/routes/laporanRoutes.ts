import { Router } from 'express';
import LaporanController from '../controllers/laporanController.js';

const router = Router();

router.get('/', LaporanController.get);

export default router;
