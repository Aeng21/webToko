import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const NOTA_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/nota');

if (!fs.existsSync(NOTA_UPLOAD_DIR)) {
  fs.mkdirSync(NOTA_UPLOAD_DIR, { recursive: true });
}

const notaStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, NOTA_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `nota-${unique}${ext}`);
  },
});

export const uploadNota = multer({
  storage: notaStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Maks 5 MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format foto nota harus JPG, PNG, atau WebP.'));
    }
  },
});

export const uploadCsv = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.csv' || file.mimetype === 'text/csv' || file.mimetype === 'application/vnd.ms-excel' || file.mimetype === 'text/plain') {
      cb(null, true);
    } else {
      cb(new Error('File harus berformat CSV (.csv).'));
    }
  },
});
