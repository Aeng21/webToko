import { Request, Response } from 'express';
import { z } from 'zod';
import StokOpnameModel from '../models/stokOpnameModel.js';
import RingkasanModel from '../models/ringkasanModel.js';
import { kirimGagal, parseId, pesanZod, tanggalWajib, teksOpsional, uang } from '../utils/respon.js';
import { hariIniWib } from '../utils/tanggal.js';

const opnameSchema = z.object({
  tanggal: tanggalWajib(),
  nilai_hitung: uang('Nilai barang hasil hitung'),
  catatan: teksOpsional(255),
});

class StokOpnameController {
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const [riwayat, perkiraan_sekarang] = await Promise.all([
        StokOpnameModel.getAll(),
        RingkasanModel.perkiraanNilaiBarang(hariIniWib()),
      ]);
      res.status(200).json({ success: true, data: { riwayat, perkiraan_sekarang } });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal mengambil data stok opname', error);
    }
  }

  static async create(req: Request, res: Response): Promise<void> {
    try {
      const parsed = opnameSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, message: pesanZod(parsed.error) });
        return;
      }
      // Bandingkan dengan perkiraan dari stok opname sebelumnya
      const perkiraan = await RingkasanModel.perkiraanNilaiBarang(parsed.data.tanggal, true);
      const id = await StokOpnameModel.create({ ...parsed.data, perkiraan_saat_itu: perkiraan.nilai_barang });
      res.status(201).json({
        success: true,
        message: 'Stok opname tersimpan',
        data: { id, ...parsed.data, perkiraan_saat_itu: perkiraan.nilai_barang },
      });
    } catch (error: unknown) {
      if ((error as { code?: string })?.code === 'ER_DUP_ENTRY') {
        res.status(409).json({ success: false, message: 'Tanggal ini sudah ada stok opname. Hapus dulu yang lama.' });
        return;
      }
      kirimGagal(res, 'Gagal menyimpan stok opname', error);
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const id = parseId(req.params.id);
      if (id === null) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
      }
      const affectedRows = await StokOpnameModel.delete(id);
      if (affectedRows === 0) {
        res.status(404).json({ success: false, message: 'Data tidak ditemukan' });
        return;
      }
      res.status(200).json({ success: true, message: 'Stok opname dihapus' });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal menghapus stok opname', error);
    }
  }
}

export default StokOpnameController;
