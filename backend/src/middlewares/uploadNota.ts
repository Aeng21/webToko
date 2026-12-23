import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const FOLDER_UPLOADS = path.resolve(__dirname, '../../uploads');
const FOLDER_NOTA = path.join(FOLDER_UPLOADS, 'nota');
fs.mkdirSync(FOLDER_NOTA, { recursive: true });

// Foto nota (opsional) disimpan di backend/uploads/nota
const uploadNota = multer({
  storage: multer.diskStorage({
    destination: FOLDER_NOTA,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('File nota harus berupa foto'));
  },
});

export function hapusFotoNota(fotoNota: string | null | undefined): void {
  if (!fotoNota) return;
  const lokasi = path.join(FOLDER_UPLOADS, fotoNota);
  if (lokasi.startsWith(FOLDER_UPLOADS)) fs.rm(lokasi, { force: true }, () => {});
}

export default uploadNota;
