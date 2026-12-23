import { Router } from 'express';
import authRoutes from './authRoutes.js';
import berandaRoutes from './berandaRoutes.js';
import tutupHariRoutes from './tutupHariRoutes.js';
import kejadianRoutes from './kejadianRoutes.js';
import pengaturanRoutes from './pengaturanRoutes.js';
import supplierRoutes from './supplierRoutes.js';
import kasbonRoutes from './kasbonRoutes.js';
import barangRoutes from './barangRoutes.js';
import laporanRoutes from './laporanRoutes.js';
import stokOpnameRoutes from './stokOpnameRoutes.js';
import dataLamaRoutes from './dataLamaRoutes.js';
import imporQrisRoutes from './imporQrisRoutes.js';
import ParseCeritaController from '../controllers/parseCeritaController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/beranda', berandaRoutes);
router.use('/tutup-hari', tutupHariRoutes);
router.use('/kejadian', kejadianRoutes);
router.use('/pengaturan', pengaturanRoutes);
router.use('/supplier', supplierRoutes);
router.use('/kasbon', kasbonRoutes);
router.use('/barang', barangRoutes);
router.use('/laporan', laporanRoutes);
router.use('/stok-opname', stokOpnameRoutes);
router.use('/data-lama', dataLamaRoutes);
router.use('/impor-qris', imporQrisRoutes);

// Persiapan Tahap 2 (AI): endpoint stub
router.post('/parse-cerita', requireAuth, ParseCeritaController.parse);

export default router;
