import { Request, Response } from 'express';
import { z } from 'zod';
import TutupHariModel from '../models/tutupHariModel.js';
import KejadianModel from '../models/kejadianModel.js';
import RingkasanModel from '../models/ringkasanModel.js';
import { kirimGagal, pesanZod, uang } from '../utils/respon.js';
import { isTanggal } from '../utils/tanggal.js';

const tutupHariSchema = z.object({
  uang_dibawa_pagi: uang('Uang dibawa pagi'),
  setoran_malam: uang('Setoran malam'),
  receh_ditinggal: uang('Receh ditinggal'),
  qris: uang('QRIS'),
});

class TutupHariController {
  // Data satu tanggal: isian yang sudah tersimpan, receh kemarin, daftar uang keluar
  static async get(req: Request, res: Response): Promise<void> {
    try {
      const tanggal = req.params.tanggal;
      if (!isTanggal(tanggal)) {
        res.status(400).json({ success: false, message: 'Tanggal tidak valid' });
        return;
      }
      const tersimpan = await TutupHariModel.getByTanggal(tanggal);
      const [receh_kemarin, uang_keluar] = await Promise.all([
        RingkasanModel.recehKemarin(tanggal),
        KejadianModel.getByTanggal(tanggal),
      ]);
      res.status(200).json({
        success: true,
        data: { tanggal, tersimpan: tersimpan ?? null, receh_kemarin, uang_keluar },
      });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal memuat data tutup hari', error);
    }
  }

  // Pratinjau hasil hitung tanpa menyimpan
  static async hitung(req: Request, res: Response): Promise<void> {
    try {
      const tanggal = req.params.tanggal;
      const parsed = tutupHariSchema.safeParse(req.body);
      if (!isTanggal(tanggal) || !parsed.success) {
        res.status(400).json({ success: false, message: parsed.success ? 'Tanggal tidak valid' : pesanZod(parsed.error) });
        return;
      }
      res.status(200).json({ success: true, data: await RingkasanModel.hitungSatuHari(tanggal, parsed.data) });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal menghitung penjualan', error);
    }
  }

  static async simpan(req: Request, res: Response): Promise<void> {
    try {
      const tanggal = req.params.tanggal;
      if (!isTanggal(tanggal)) {
        res.status(400).json({ success: false, message: 'Tanggal tidak valid' });
        return;
      }
      const parsed = tutupHariSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, message: pesanZod(parsed.error) });
        return;
      }
      const ada = await TutupHariModel.getByTanggal(tanggal);
      if (ada && ada.data_lama) {
        res.status(409).json({
          success: false,
          message: 'Tanggal ini sudah diisi sebagai Data Lama. Hapus dulu di menu Data Lama kalau mau diisi lengkap.',
        });
        return;
      }
      await TutupHariModel.simpan(tanggal, parsed.data);
      const hasil = await RingkasanModel.hitungSatuHari(tanggal, parsed.data);
      res.status(200).json({ success: true, message: 'Tutup hari tersimpan', data: hasil });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal menyimpan tutup hari', error);
    }
  }
}

export default TutupHariController;
