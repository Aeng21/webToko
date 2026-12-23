import { Request, Response } from 'express';
import { z } from 'zod';
import BarangModel from '../models/barangModel.js';
import { parseCsvBarang } from '../models/services/csvService.js';
import { parseRupiah } from '../utils/rupiah.js';

const barangSchema = z.object({
  nama: z.string().trim().min(1, 'Nama barang wajib diisi').max(150),
  kategori: z.string().trim().min(1, 'Kategori wajib diisi').max(80),
  satuan: z.string().trim().min(1, 'Satuan wajib diisi').max(40),
  harga_modal: z.union([z.number(), z.string()]),
  harga_jual: z.union([z.number(), z.string()]),
});

function parseId(raw: unknown): number | null {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

class BarangController {
  static async list(req: Request, res: Response): Promise<void> {
    const cari = typeof req.query.cari === 'string' ? req.query.cari.trim() : undefined;
    const kategori = typeof req.query.kategori === 'string' && req.query.kategori.trim() !== '' ? req.query.kategori.trim() : undefined;
    const items = await BarangModel.findAll({ cari, kategori, hanyaAktif: true });
    res.json({ success: true, data: items });
  }

  static async listKategori(_req: Request, res: Response): Promise<void> {
    const kategori = await BarangModel.getKategoriList();
    res.json({ success: true, data: kategori });
  }

  static async getDetail(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'ID barang tidak valid.' });
      return;
    }
    const detail = await BarangModel.findByIdWithRiwayat(id);
    if (!detail) {
      res.status(404).json({ success: false, message: 'Barang tidak ditemukan.' });
      return;
    }
    res.json({ success: true, data: detail });
  }

  static async create(req: Request, res: Response): Promise<void> {
    const parsed = barangSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(', '),
      });
      return;
    }
    const modal = parseRupiah(parsed.data.harga_modal);
    const jual = parseRupiah(parsed.data.harga_jual);
    if (modal === null || modal < 0 || jual === null || jual < 0) {
      res.status(400).json({ success: false, message: 'Harga modal dan harga jual harus angka >= 0.' });
      return;
    }

    try {
      const id = await BarangModel.create({
        nama: parsed.data.nama,
        kategori: parsed.data.kategori,
        satuan: parsed.data.satuan,
        harga_modal: modal,
        harga_jual: jual,
      });
      res.status(201).json({
        success: true,
        message: 'Barang berhasil ditambahkan.',
        data: { id },
      });
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === 'ER_DUP_ENTRY') {
        res.status(409).json({ success: false, message: 'Nama barang sudah terdaftar.' });
        return;
      }
      throw err;
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'ID barang tidak valid.' });
      return;
    }
    const parsed = barangSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(', '),
      });
      return;
    }
    const modal = parseRupiah(parsed.data.harga_modal);
    const jual = parseRupiah(parsed.data.harga_jual);
    if (modal === null || modal < 0 || jual === null || jual < 0) {
      res.status(400).json({ success: false, message: 'Harga modal dan harga jual harus angka >= 0.' });
      return;
    }

    const ok = await BarangModel.update(
      id,
      {
        nama: parsed.data.nama,
        kategori: parsed.data.kategori,
        satuan: parsed.data.satuan,
        harga_modal: modal,
        harga_jual: jual,
      },
      req.session.user!.id
    );
    if (!ok) {
      res.status(404).json({ success: false, message: 'Barang tidak ditemukan.' });
      return;
    }
    res.json({ success: true, message: 'Data barang berhasil diperbarui.' });
  }

  static async delete(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'ID barang tidak valid.' });
      return;
    }
    const ok = await BarangModel.softDelete(id);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Barang tidak ditemukan.' });
      return;
    }
    res.json({ success: true, message: 'Barang berhasil dihapus dari daftar aktif.' });
  }

  static async importCsv(req: Request, res: Response): Promise<void> {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'File CSV wajib diunggah.' });
      return;
    }
    try {
      const { valid, errors } = parseCsvBarang(req.file.buffer);
      if (valid.length === 0) {
        res.status(400).json({
          success: false,
          message: 'Tidak ada baris barang yang valid di CSV.',
          data: { errors },
        });
        return;
      }
      const hasil = await BarangModel.upsertBatch(valid, req.session.user!.id);
      res.json({
        success: true,
        message: `Impor selesai: ${hasil.ditambah} barang baru, ${hasil.diperbarui} barang diperbarui.`,
        data: { ...hasil, errors },
      });
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err instanceof Error ? err.message : 'Gagal membaca file CSV.',
      });
    }
  }
}

export default BarangController;
