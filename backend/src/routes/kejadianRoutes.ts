import { Router } from 'express';
import KejadianController from '../controllers/kejadianController.js';
import uploadNota from '../middlewares/uploadNota.js';

const router = Router();

router.get('/', KejadianController.getByTanggal);
router.post('/', uploadNota.single('foto_nota'), KejadianController.create);
router.delete('/:id', KejadianController.delete);

export default router;
