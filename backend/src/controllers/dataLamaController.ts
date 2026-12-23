import { Request, Response } from 'express';
import { z } from 'zod';
import TutupHariModel from '../models/tutupHariModel.js';
import { kirimGagal, parseId, pesanZod, tanggalWajib, teksOpsional, uang } from '../utils/respon.js';
import { isTanggal } from '../utils/tanggal.js';

const dataLamaSchema = z.object({
  baris: z
    .array(
      z.object({
        tanggal: tanggalWajib().refine(isTanggal, 'Tanggal tidak valid'),
        setoran_malam: uang('Setoran'),
        catatan: teksOpsional(255),
      })
    )
    .min(1, 'Isi minimal satu baris')
    .max(400, 'Maksimal 400 baris sekali simpan'),
});

class DataLamaController {
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json({ success: true, data: await TutupHariModel.getDataLama() });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal mengambil data lama', error);
    }
  }

  static async createBanyak(req: Request, res: Response): Promise<void> {
    try {
      const parsed = dataLamaSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, message: pesanZod(parsed.error) });
        return;
      }
      const baris = parsed.data.baris;
      const tanggal = baris.map((b) => b.tanggal);
      const dobel = tanggal.filter((t, i) => tanggal.indexOf(t) !== i);
      if (dobel.length) {
        res.status(400).json({ success: false, message: `Tanggal ditulis dua kali: ${[...new Set(dobel)].join(', ')}` });
        return;
      }
      const sudahAda = await TutupHariModel.cariTanggalAda(tanggal);
      if (sudahAda.length) {
        res.status(409).json({ success: false, message: `Tanggal ini sudah ada isinya: ${sudahAda.join(', ')}` });
        return;
      }
      const jumlah = await TutupHariModel.createDataLama(baris);
      res.status(201).json({ success: true, message: `${jumlah} hari data lama tersimpan` });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal menyimpan data lama', error);
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const id = parseId(req.params.id);
      if (id === null) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
      }
      const affectedRows = await TutupHariModel.deleteDataLama(id);
      if (affectedRows === 0) {
        res.status(404).json({ success: false, message: 'Data tidak ditemukan' });
        return;
      }
      res.status(200).json({ success: true, message: 'Data lama dihapus' });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal menghapus data lama', error);
    }
  }
}

export default DataLamaController;
