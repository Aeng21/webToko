import { Router } from 'express';
import DataLamaController from '../controllers/dataLamaController.js';

const router = Router();

router.get('/', DataLamaController.getAll);
router.post('/', DataLamaController.createBanyak);
router.delete('/:id', DataLamaController.delete);

export default router;
