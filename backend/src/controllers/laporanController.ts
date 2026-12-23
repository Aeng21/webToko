import { Request, Response } from 'express';
import RingkasanModel from '../models/ringkasanModel.js';
import { kirimGagal } from '../utils/respon.js';
import { isTanggal } from '../utils/tanggal.js';

class LaporanController {
  static async get(req: Request, res: Response): Promise<void> {
    try {
      const { dari, sampai } = req.query;
      if (!isTanggal(dari) || !isTanggal(sampai) || dari > sampai) {
        res.status(400).json({ success: false, message: 'Rentang tanggal tidak valid' });
        return;
      }
      res.status(200).json({ success: true, data: await RingkasanModel.laporan(dari, sampai) });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal membuat laporan', error);
    }
  }
}

export default LaporanController;
