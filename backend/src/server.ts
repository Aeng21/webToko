import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';

import pengaturanRoutes from './routes/pengaturanRoutes.js';
import berandaRoutes from './routes/berandaRoutes.js';
import tutupHariRoutes from './routes/tutupHariRoutes.js';
import kejadianRoutes from './routes/kejadianRoutes.js';
import barangRoutes from './routes/barangRoutes.js';
import supplierRoutes from './routes/supplierRoutes.js';
import laporanRoutes from './routes/laporanRoutes.js';
import stokOpnameRoutes from './routes/stokOpnameRoutes.js';
import dataLamaRoutes from './routes/dataLamaRoutes.js';
import { FOLDER_UPLOADS } from './middlewares/uploadNota.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:2000' }));
app.use(express.json({ limit: '200kb' }));
app.use(express.urlencoded({ extended: true, limit: '200kb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 2000,
  standardHeaders: true,
  legacyHeaders: false,
});

// Foto nota
app.use('/uploads', express.static(FOLDER_UPLOADS));

// Routes
app.get('/', (req: Request, res: Response) => {
  res.json({
    message: 'Server toko berjalan dengan baik!',
    endpoints: {
      pengaturan: '/api/pengaturan',
      beranda: '/api/beranda',
      tutupHari: '/api/tutup-hari/:tanggal',
      uangKeluar: '/api/kejadian',
      barang: '/api/barang',
      supplier: '/api/supplier',
      laporan: '/api/laporan?dari=&sampai=',
      stokOpname: '/api/stok-opname',
      dataLama: '/api/data-lama',
    },
  });
});

app.use('/api', apiLimiter);
app.use('/api/pengaturan', pengaturanRoutes);
app.use('/api/beranda', berandaRoutes);
app.use('/api/tutup-hari', tutupHariRoutes);
app.use('/api/kejadian', kejadianRoutes);
app.use('/api/barang', barangRoutes);
app.use('/api/supplier', supplierRoutes);
app.use('/api/laporan', laporanRoutes);
app.use('/api/stok-opname', stokOpnameRoutes);
app.use('/api/data-lama', dataLamaRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan' });
});

// Error handler
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError || (err instanceof Error && err.message.includes('foto'))) {
    const pesan = err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE'
      ? 'Foto nota terlalu besar (maksimal 8 MB)'
      : (err as Error).message;
    res.status(400).json({ success: false, message: pesan });
    return;
  }
  console.error(err instanceof Error ? err.stack : err);
  res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan pada server',
    error: process.env.NODE_ENV !== 'production' ? (err instanceof Error ? err.message : String(err)) : undefined,
  });
});

// Jalankan server
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
