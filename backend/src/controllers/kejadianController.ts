import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import {
  ATURAN_KEJADIAN,
  JENIS_KEJADIAN_LIST,
  KANTONG_LIST,
  JenisKejadian,
  Kantong,
} from '../config/constants.js';
import KejadianModel from '../models/kejadianModel.js';
import { isValidDateStr } from '../utils/dateWib.js';
import { parseRupiah } from '../utils/rupiah.js';
import { NOTA_UPLOAD_DIR } from '../middlewares/uploadMiddleware.js';

const rincianBarangItemSchema = z.object({
  barang_id: z.coerce.number().int().positive(),
  jumlah: z.coerce.number().positive(),
  harga_satuan: z.union([z.number(), z.string()]).transform((v) => parseRupiah(v) ?? -1),
});

function parseId(raw: unknown): number | null {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function parseRincianBarang(raw: unknown): Array<{ barang_id: number; jumlah: number; harga_satuan: number }> | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  let arr: unknown = raw;
  if (typeof raw === 'string') {
    try {
      arr = JSON.parse(raw);
    } catch {
      return undefined;
    }
  }
  if (!Array.isArray(arr)) return undefined;
  const result: Array<{ barang_id: number; jumlah: number; harga_satuan: number }> = [];
  for (const item of arr) {
    const parsed = rincianBarangItemSchema.safeParse(item);
    if (parsed.success && parsed.data.harga_satuan >= 0) {
      result.push(parsed.data);
    }
  }
  return result;
}

function validateKejadianPayload(body: Record<string, unknown>) {
  const tanggal = typeof body.tanggal === 'string' ? body.tanggal.trim() : '';
  if (!isValidDateStr(tanggal)) {
    return { error: 'Tanggal wajib diisi dengan format YYYY-MM-DD.' };
  }

  const jenis = body.jenis as JenisKejadian;
  if (!JENIS_KEJADIAN_LIST.includes(jenis)) {
    return { error: 'Jenis kejadian tidak valid.' };
  }

  const aturan = ATURAN_KEJADIAN[jenis];
  if (!aturan.tampilDiFormManual) {
    return { error: 'Bawa Pagi dan Setoran Malam dicatat melalui halaman Tutup Hari.' };
  }

  const jumlah = parseRupiah(body.jumlah);
  if (jumlah === null || jumlah <= 0) {
    return { error: 'Jumlah uang harus berupa angka lebih dari 0.' };
  }

  let dariKantong = (typeof body.dari_kantong === 'string' ? body.dari_kantong.trim() : '') as Kantong;
  if (!dariKantong) {
    dariKantong = aturan.dariOptions[0];
  }
  if (!KANTONG_LIST.includes(dariKantong) || !aturan.dariOptions.includes(dariKantong)) {
    return {
      error: `Pilihan "dari kantong" (${dariKantong}) tidak sesuai untuk jenis ${aturan.label}.`,
    };
  }

  const keKantong = aturan.keKantong;

  const supplierId = body.supplier_id ? Number(body.supplier_id) : null;
  if (aturan.perluSupplier === 'wajib' && (!supplierId || !Number.isInteger(supplierId) || supplierId <= 0)) {
    return { error: `Supplier wajib dipilih untuk ${aturan.label}.` };
  }

  const pembeliId = body.pembeli_id ? Number(body.pembeli_id) : null;
  if (aturan.perluPembeli === 'wajib' && (!pembeliId || !Number.isInteger(pembeliId) || pembeliId <= 0)) {
    return { error: `Nama pembeli wajib dipilih untuk ${aturan.label}.` };
  }

  const jatuhTempo =
    aturan.perluJatuhTempo && typeof body.jatuh_tempo === 'string' && body.jatuh_tempo.trim() !== ''
      ? body.jatuh_tempo.trim()
      : null;
  if (jatuhTempo && !isValidDateStr(jatuhTempo)) {
    return { error: 'Format tanggal jatuh tempo tidak valid.' };
  }

  const kategori = typeof body.kategori === 'string' && body.kategori.trim() !== '' ? body.kategori.trim().slice(0, 80) : null;
  const catatan = typeof body.catatan === 'string' && body.catatan.trim() !== '' ? body.catatan.trim().slice(0, 1000) : null;
  const rincianBarang = aturan.bisaRincianBarang ? parseRincianBarang(body.rincian_barang) : undefined;

  return {
    data: {
      tanggal,
      jenis,
      jumlah,
      dari_kantong: dariKantong,
      ke_kantong: keKantong,
      supplier_id: supplierId && supplierId > 0 ? supplierId : null,
      pembeli_id: pembeliId && pembeliId > 0 ? pembeliId : null,
      kategori,
      catatan,
      jatuh_tempo: jatuhTempo,
      rincian_barang: rincianBarang,
    },
  };
}

class KejadianController {
  static async getAturan(_req: Request, res: Response): Promise<void> {
    res.json({ success: true, data: ATURAN_KEJADIAN });
  }

  static async list(req: Request, res: Response): Promise<void> {
    const tanggal = typeof req.query.tanggal === 'string' && isValidDateStr(req.query.tanggal) ? req.query.tanggal : undefined;
    const dari = typeof req.query.dari === 'string' && isValidDateStr(req.query.dari) ? req.query.dari : undefined;
    const sampai = typeof req.query.sampai === 'string' && isValidDateStr(req.query.sampai) ? req.query.sampai : undefined;
    const jenis =
      typeof req.query.jenis === 'string' && JENIS_KEJADIAN_LIST.includes(req.query.jenis as JenisKejadian)
        ? (req.query.jenis as JenisKejadian)
        : undefined;
    const dari_kantong =
      typeof req.query.dari_kantong === 'string' && KANTONG_LIST.includes(req.query.dari_kantong as Kantong)
        ? (req.query.dari_kantong as Kantong)
        : undefined;
    const sertakanOtomatis = req.query.sertakan_otomatis === 'true';

    const items = await KejadianModel.findAll({
      tanggal,
      dari,
      sampai,
      jenis,
      dari_kantong,
      sertakan_otomatis: sertakanOtomatis,
    });

    res.json({ success: true, data: items });
  }

  static async getById(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'ID kejadian tidak valid.' });
      return;
    }
    const item = await KejadianModel.findById(id);
    if (!item) {
      res.status(404).json({ success: false, message: 'Kejadian tidak ditemukan.' });
      return;
    }
    res.json({ success: true, data: item });
  }

  static async create(req: Request, res: Response): Promise<void> {
    const validated = validateKejadianPayload(req.body as Record<string, unknown>);
    if ('error' in validated) {
      if (req.file) {
        fs.unlink(req.file.path, () => undefined);
      }
      res.status(400).json({ success: false, message: validated.error });
      return;
    }

    const fotoNota = req.file ? req.file.filename : null;
    const id = await KejadianModel.create({
      ...validated.data,
      foto_nota: fotoNota,
      sumber: 'FORM',
      status: 'TERKONFIRMASI',
      dibuat_oleh: req.session.user!.id,
    });

    const created = await KejadianModel.findById(id);
    res.status(201).json({
      success: true,
      message: 'Kejadian berhasil dicatat.',
      data: created,
    });
  }

  static async update(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'ID kejadian tidak valid.' });
      return;
    }

    const existing = await KejadianModel.findById(id);
    if (!existing) {
      if (req.file) fs.unlink(req.file.path, () => undefined);
      res.status(404).json({ success: false, message: 'Kejadian tidak ditemukan.' });
      return;
    }

    if (existing.tutup_hari_id !== null) {
      if (req.file) fs.unlink(req.file.path, () => undefined);
      res.status(400).json({
        success: false,
        message: 'Mutasi otomatis Bawa Pagi / Setoran Malam diubah melalui halaman Tutup Hari.',
      });
      return;
    }

    const validated = validateKejadianPayload(req.body as Record<string, unknown>);
    if ('error' in validated) {
      if (req.file) fs.unlink(req.file.path, () => undefined);
      res.status(400).json({ success: false, message: validated.error });
      return;
    }

    let fotoNota = existing.foto_nota;
    const hapusFoto = req.body.hapus_foto === 'true' || req.body.hapus_foto === true;
    if (req.file) {
      if (existing.foto_nota) {
        fs.unlink(path.join(NOTA_UPLOAD_DIR, existing.foto_nota), () => undefined);
      }
      fotoNota = req.file.filename;
    } else if (hapusFoto && existing.foto_nota) {
      fs.unlink(path.join(NOTA_UPLOAD_DIR, existing.foto_nota), () => undefined);
      fotoNota = null;
    }

    await KejadianModel.update(id, {
      ...validated.data,
      foto_nota: fotoNota,
    });

    const updated = await KejadianModel.findById(id);
    res.json({
      success: true,
      message: 'Kejadian berhasil diperbarui.',
      data: updated,
    });
  }

  static async delete(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'ID kejadian tidak valid.' });
      return;
    }

    const existing = await KejadianModel.findById(id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Kejadian tidak ditemukan.' });
      return;
    }

    if (existing.tutup_hari_id !== null) {
      res.status(400).json({
        success: false,
        message: 'Mutasi otomatis dari Tutup Hari tidak bisa dihapus langsung di sini.',
      });
      return;
    }

    const ok = await KejadianModel.delete(id);
    if (ok && existing.foto_nota) {
      fs.unlink(path.join(NOTA_UPLOAD_DIR, existing.foto_nota), () => undefined);
    }

    res.json({ success: true, message: 'Kejadian berhasil dihapus.' });
  }
}

export default KejadianController;
