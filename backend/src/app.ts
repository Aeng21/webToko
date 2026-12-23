import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import session from 'express-session';
import MySQLStoreFactory from 'express-mysql-session';
import dotenv from 'dotenv';

import pool from './config/database.js';
import apiRoutes from './routes/index.js';
import { requireAuth } from './middlewares/authMiddleware.js';
import { NOTA_UPLOAD_DIR } from './middlewares/uploadMiddleware.js';
import { errorHandler, notFoundHandler } from './middlewares/errorMiddleware.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.tailwindcss.com', 'https://cdn.jsdelivr.net'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
        },
      },
    })
  );

  app.use(
    cors({
      origin: process.env.FRONTEND_URL || 'http://localhost:2000',
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  const MySQLStore = MySQLStoreFactory(session as unknown as typeof import('express-session'));
  const sessionStore = new MySQLStore(
    {
      createDatabaseTable: true,
      clearExpired: true,
      checkExpirationInterval: 15 * 60 * 1000,
      expiration: 7 * 24 * 60 * 60 * 1000, // 7 hari agar ibu tidak sering login ulang di HP
    },
    pool as unknown as never
  );

  app.use(
    session({
      name: 'toko_plastik.sid',
      secret: process.env.SESSION_SECRET || 'toko_plastik_dev_secret',
      store: sessionStore,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      },
    })
  );

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 50,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Terlalu banyak percobaan login, tunggu sebentar.' },
  });
  app.use('/api/auth/login', authLimiter);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ success: true, message: 'Server Toko Plastik berjalan baik.', timezone: 'Asia/Jakarta' });
  });

  // Foto nota hanya bisa diakses setelah login
  app.get('/uploads/nota/:filename', requireAuth, (req, res) => {
    const safeName = path.basename(String(req.params.filename));
    const fullPath = path.join(NOTA_UPLOAD_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      res.status(404).json({ success: false, message: 'Foto nota tidak ditemukan.' });
      return;
    }
    res.sendFile(fullPath);
  });

  // API Routes
  app.use('/api', apiRoutes);

  // Layani hasil build frontend (jika sudah di-build untuk produksi)
  const frontendDist = path.resolve(__dirname, '../../frontend/dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
