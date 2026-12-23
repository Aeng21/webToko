import { Request, Response } from 'express';
import { z } from 'zod';
import SupplierModel from '../models/supplierModel.js';
import KejadianModel from '../models/kejadianModel.js';
import RingkasanModel from '../models/ringkasanModel.js';
import { kirimGagal, parseId, pesanZod, teksOpsional, uang } from '../utils/respon.js';

const supplierSchema = z.object({
  nama: z.string().trim().min(1, 'Nama toko wajib diisi').max(100, 'Nama maksimal 100 huruf'),
  telepon: teksOpsional(30),
  catatan: teksOpsional(255),
  utang_awal: uang('Utang awal'),
});

function isDuplikat(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'ER_DUP_ENTRY';
}

class SupplierController {
  // Daftar supplier lengkap dengan sisa utang dan jatuh tempo terdekat
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json({ success: true, data: await RingkasanModel.utangPerSupplier() });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal mengambil data supplier', error);
    }
  }

  static async getRiwayat(req: Request, res: Response): Promise<void> {
    try {
      const id = parseId(req.params.id);
      if (id === null) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
      }
      res.status(200).json({ success: true, data: await KejadianModel.getBySupplier(id) });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal mengambil riwayat utang', error);
    }
  }

  static async create(req: Request, res: Response): Promise<void> {
    try {
      const parsed = supplierSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, message: pesanZod(parsed.error) });
        return;
      }
      const id = await SupplierModel.create(parsed.data);
      res.status(201).json({ success: true, message: 'Supplier ditambahkan', data: { id, ...parsed.data } });
    } catch (error: unknown) {
      if (isDuplikat(error)) {
        res.status(409).json({ success: false, message: 'Nama toko ini sudah ada' });
        return;
      }
      kirimGagal(res, 'Gagal menambah supplier', error);
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    try {
      const id = parseId(req.params.id);
      if (id === null) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
      }
      const parsed = supplierSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, message: pesanZod(parsed.error) });
        return;
      }
      const affectedRows = await SupplierModel.update(id, parsed.data);
      if (affectedRows === 0) {
        res.status(404).json({ success: false, message: 'Supplier tidak ditemukan' });
        return;
      }
      res.status(200).json({ success: true, message: 'Supplier diubah', data: { id, ...parsed.data } });
    } catch (error: unknown) {
      if (isDuplikat(error)) {
        res.status(409).json({ success: false, message: 'Nama toko ini sudah ada' });
        return;
      }
      kirimGagal(res, 'Gagal mengubah supplier', error);
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const id = parseId(req.params.id);
      if (id === null) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
      }
      const affectedRows = await SupplierModel.delete(id);
      if (affectedRows === 0) {
        res.status(404).json({ success: false, message: 'Supplier tidak ditemukan' });
        return;
      }
      res.status(200).json({ success: true, message: 'Supplier dihapus' });
    } catch (error: unknown) {
      if ((error as { code?: string })?.code === 'ER_ROW_IS_REFERENCED_2') {
        res.status(409).json({
          success: false,
          message: 'Supplier ini sudah punya catatan kulakan / utang, jadi tidak bisa dihapus.',
        });
        return;
      }
      kirimGagal(res, 'Gagal menghapus supplier', error);
    }
  }
}

export default SupplierController;
