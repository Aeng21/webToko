import { Request, Response } from 'express';
import { z } from 'zod';
import PengaturanModel from '../models/pengaturanModel.js';
import { kirimGagal, pesanZod, tanggalWajib, uang } from '../utils/respon.js';

const pengaturanSchema = z.object({
  receh_awal_laci: uang('Receh di laci'),
  uang_awal_ibu: uang('Uang yang dipegang Ibu'),
  tanggal_mulai: tanggalWajib('Tanggal mulai'),
});

class PengaturanController {
  static async get(req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json({ success: true, data: await PengaturanModel.get() });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal mengambil uang awal', error);
    }
  }

  static async simpan(req: Request, res: Response): Promise<void> {
    try {
      const parsed = pengaturanSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, message: pesanZod(parsed.error) });
        return;
      }
      await PengaturanModel.simpan(parsed.data);
      res.status(200).json({ success: true, message: 'Uang awal tersimpan', data: parsed.data });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal menyimpan uang awal', error);
    }
  }
}

export default PengaturanController;
