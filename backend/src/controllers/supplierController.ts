import { Request, Response } from 'express';
import { z } from 'zod';
import SupplierModel from '../models/supplierModel.js';
import { parseRupiah } from '../utils/rupiah.js';

const supplierSchema = z.object({
  nama: z.string().trim().min(1, 'Nama supplier wajib diisi').max(120),
  kontak: z.string().trim().max(60).optional().nullable(),
  alamat: z.string().trim().max(500).optional().nullable(),
  utang_awal: z.union([z.number(), z.string()]).optional(),
  catatan: z.string().trim().max(500).optional().nullable(),
});

function parseId(raw: unknown): number | null {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

class SupplierController {
  static async list(_req: Request, res: Response): Promise<void> {
    const items = await SupplierModel.findAllWithSaldo(true);
    res.json({ success: true, data: items });
  }

  static async getDetail(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'ID supplier tidak valid.' });
      return;
    }
    const detail = await SupplierModel.findByIdWithRiwayat(id);
    if (!detail) {
      res.status(404).json({ success: false, message: 'Supplier tidak ditemukan.' });
      return;
    }
    res.json({ success: true, data: detail });
  }

  static async create(req: Request, res: Response): Promise<void> {
    const parsed = supplierSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(', '),
      });
      return;
    }

    const utangAwal =
      parsed.data.utang_awal !== undefined && String(parsed.data.utang_awal).trim() !== ''
        ? parseRupiah(parsed.data.utang_awal)
        : 0;
    if (utangAwal === null || utangAwal < 0) {
      res.status(400).json({ success: false, message: 'Utang awal harus berupa angka >= 0.' });
      return;
    }

    try {
      const id = await SupplierModel.create({
        nama: parsed.data.nama,
        kontak: parsed.data.kontak || null,
        alamat: parsed.data.alamat || null,
        utang_awal: utangAwal,
        catatan: parsed.data.catatan || null,
      });
      res.status(201).json({
        success: true,
        message: 'Supplier berhasil ditambahkan.',
        data: { id },
      });
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === 'ER_DUP_ENTRY') {
        res.status(409).json({ success: false, message: 'Nama supplier sudah terdaftar.' });
        return;
      }
      throw err;
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'ID supplier tidak valid.' });
      return;
    }
    const parsed = supplierSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(', '),
      });
      return;
    }
    const utangAwal =
      parsed.data.utang_awal !== undefined && String(parsed.data.utang_awal).trim() !== ''
        ? parseRupiah(parsed.data.utang_awal)
        : 0;
    if (utangAwal === null || utangAwal < 0) {
      res.status(400).json({ success: false, message: 'Utang awal harus berupa angka >= 0.' });
      return;
    }

    const ok = await SupplierModel.update(id, {
      nama: parsed.data.nama,
      kontak: parsed.data.kontak || null,
      alamat: parsed.data.alamat || null,
      utang_awal: utangAwal,
      catatan: parsed.data.catatan || null,
    });
    if (!ok) {
      res.status(404).json({ success: false, message: 'Supplier tidak ditemukan.' });
      return;
    }
    res.json({ success: true, message: 'Data supplier berhasil diperbarui.' });
  }

  static async delete(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'ID supplier tidak valid.' });
      return;
    }
    const ok = await SupplierModel.softDelete(id);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Supplier tidak ditemukan.' });
      return;
    }
    res.json({ success: true, message: 'Supplier berhasil dinonaktifkan.' });
  }
}

export default SupplierController;
