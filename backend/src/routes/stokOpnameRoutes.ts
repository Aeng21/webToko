import { Router } from 'express';
import StokOpnameController from '../controllers/stokOpnameController.js';

const router = Router();

router.get('/', StokOpnameController.getAll);
router.post('/', StokOpnameController.create);
router.delete('/:id', StokOpnameController.delete);

export default router;
