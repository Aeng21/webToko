import { Router } from 'express';
import BerandaController from '../controllers/berandaController.js';

const router = Router();

router.get('/', BerandaController.get);

export default router;
