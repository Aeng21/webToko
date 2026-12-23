import { Request, Response } from 'express';
import RingkasanModel from '../models/ringkasanModel.js';
import { kirimGagal } from '../utils/respon.js';

class BerandaController {
  static async get(req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json({ success: true, data: await RingkasanModel.beranda() });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal memuat beranda', error);
    }
  }
}

export default BerandaController;
