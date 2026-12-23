import { Request, Response } from 'express';
import { z } from 'zod';
import PembeliModel from '../models/pembeliModel.js';
import { parseRupiah } from '../utils/rupiah.js';

const pembeliSchema = z.object({
  nama: z.string().trim().min(1, 'Nama pembeli wajib diisi').max(120),
  kontak: z.string().trim().max(60).optional().nullable(),
  kasbon_awal: z.union([z.number(), z.string()]).optional(),
  catatan: z.string().trim().max(500).optional().nullable(),
});

function parseId(raw: unknown): number | null {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

class KasbonController {
  static async listPembeli(_req: Request, res: Response): Promise<void> {
    const items = await PembeliModel.findAllWithSaldo(true);
    res.json({ success: true, data: items });
  }

  static async getDetail(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'ID pembeli tidak valid.' });
      return;
    }
    const detail = await PembeliModel.findByIdWithRiwayat(id);
    if (!detail) {
      res.status(404).json({ success: false, message: 'Pembeli tidak ditemukan.' });
      return;
    }
    res.json({ success: true, data: detail });
  }

  static async createPembeli(req: Request, res: Response): Promise<void> {
    const parsed = pembeliSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(', '),
      });
      return;
    }
    const kasbonAwal =
      parsed.data.kasbon_awal !== undefined && String(parsed.data.kasbon_awal).trim() !== ''
        ? parseRupiah(parsed.data.kasbon_awal)
        : 0;
    if (kasbonAwal === null || kasbonAwal < 0) {
      res.status(400).json({ success: false, message: 'Kasbon awal harus berupa angka >= 0.' });
      return;
    }

    try {
      const id = await PembeliModel.create({
        nama: parsed.data.nama,
        kontak: parsed.data.kontak || null,
        kasbon_awal: kasbonAwal,
        catatan: parsed.data.catatan || null,
      });
      res.status(201).json({
        success: true,
        message: 'Pembeli kasbon berhasil ditambahkan.',
        data: { id },
      });
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === 'ER_DUP_ENTRY') {
        res.status(409).json({ success: false, message: 'Nama pembeli sudah terdaftar.' });
        return;
      }
      throw err;
    }
  }

  static async updatePembeli(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'ID pembeli tidak valid.' });
      return;
    }
    const parsed = pembeliSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(', '),
      });
      return;
    }
    const kasbonAwal =
      parsed.data.kasbon_awal !== undefined && String(parsed.data.kasbon_awal).trim() !== ''
        ? parseRupiah(parsed.data.kasbon_awal)
        : 0;
    if (kasbonAwal === null || kasbonAwal < 0) {
      res.status(400).json({ success: false, message: 'Kasbon awal harus berupa angka >= 0.' });
      return;
    }

    const ok = await PembeliModel.update(id, {
      nama: parsed.data.nama,
      kontak: parsed.data.kontak || null,
      kasbon_awal: kasbonAwal,
      catatan: parsed.data.catatan || null,
    });
    if (!ok) {
      res.status(404).json({ success: false, message: 'Pembeli tidak ditemukan.' });
      return;
    }
    res.json({ success: true, message: 'Data pembeli berhasil diperbarui.' });
  }

  static async deletePembeli(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'ID pembeli tidak valid.' });
      return;
    }
    const ok = await PembeliModel.softDelete(id);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Pembeli tidak ditemukan.' });
      return;
    }
    res.json({ success: true, message: 'Pembeli berhasil dinonaktifkan.' });
  }
}

export default KasbonController;
