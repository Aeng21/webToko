import { Request, Response } from 'express';
import { z } from 'zod';
import BarangModel from '../models/barangModel.js';
import { kirimGagal, parseId, pesanZod, uang } from '../utils/respon.js';

const barangSchema = z.object({
  nama: z.string().trim().min(1, 'Nama barang wajib diisi').max(100, 'Nama maksimal 100 huruf'),
  kategori: z.string().trim().max(50, 'Kategori maksimal 50 huruf').transform((v) => v || 'Lain-lain'),
  satuan: z.string().trim().max(30, 'Satuan maksimal 30 huruf').transform((v) => v || 'pcs'),
  harga_modal: uang('Harga modal'),
  harga_jual: uang('Harga jual'),
});

class BarangController {
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json({ success: true, data: await BarangModel.getAll() });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal mengambil data barang', error);
    }
  }

  static async getRiwayat(req: Request, res: Response): Promise<void> {
    try {
      const id = parseId(req.params.id);
      if (id === null) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
      }
      res.status(200).json({ success: true, data: await BarangModel.getRiwayat(id) });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal mengambil riwayat harga', error);
    }
  }

  static async create(req: Request, res: Response): Promise<void> {
    try {
      const parsed = barangSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, message: pesanZod(parsed.error) });
        return;
      }
      const id = await BarangModel.create(parsed.data);
      res.status(201).json({ success: true, message: 'Barang ditambahkan', data: { id, ...parsed.data } });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal menambah barang', error);
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    try {
      const id = parseId(req.params.id);
      if (id === null) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
      }
      const parsed = barangSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, message: pesanZod(parsed.error) });
        return;
      }
      const affectedRows = await BarangModel.update(id, parsed.data);
      if (affectedRows === 0) {
        res.status(404).json({ success: false, message: 'Barang tidak ditemukan' });
        return;
      }
      res.status(200).json({ success: true, message: 'Barang diubah', data: { id, ...parsed.data } });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal mengubah barang', error);
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const id = parseId(req.params.id);
      if (id === null) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
      }
      const affectedRows = await BarangModel.delete(id);
      if (affectedRows === 0) {
        res.status(404).json({ success: false, message: 'Barang tidak ditemukan' });
        return;
      }
      res.status(200).json({ success: true, message: 'Barang dihapus' });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal menghapus barang', error);
    }
  }
}

export default BarangController;
