import { Request, Response } from 'express';
import { z } from 'zod';
import LogCeritaModel from '../models/logCeritaModel.js';
import { getTodayWib, isValidDateStr } from '../utils/dateWib.js';

const parseCeritaSchema = z.object({
  teks: z.string().trim().min(1, 'Teks cerita tidak boleh kosong'),
  tanggal: z.string().refine(isValidDateStr, 'Tanggal tidak valid').optional(),
  simpan_log: z.boolean().optional(),
});

/**
 * Persiapan Tahap 2 (AI):
 * Endpoint kosong yang menerima teks cerita harian ayah/ibu dan mengembalikan
 * daftar kejadian draf (array kosong pada Tahap 1).
 * Pada Tahap 2 nanti endpoint ini akan meneruskan teks ke layanan Python (Whisper/IndoBERT/CRF).
 */
class ParseCeritaController {
  static async parse(req: Request, res: Response): Promise<void> {
    const parsed = parseCeritaSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(', '),
      });
      return;
    }

    let logId: number | null = null;
    if (parsed.data.simpan_log && req.session?.user) {
      logId = await LogCeritaModel.create({
        tanggal: parsed.data.tanggal || getTodayWib(),
        teks_asli: parsed.data.teks,
        hasil_ai_json: [],
        dibuat_oleh: req.session.user.id,
      });
    }

    res.json({
      success: true,
      message: 'Endpoint siap untuk integrasi layanan AI Tahap 2. Saat ini mengembalikan daftar draf kosong.',
      data: {
        draf: [],
        log_cerita_id: logId,
      },
    });
  }
}

export default ParseCeritaController;
