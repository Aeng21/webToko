import { Request, Response } from 'express';
import { z } from 'zod';
import TutupHariModel from '../models/tutupHariModel.js';
import { isValidDateStr } from '../utils/dateWib.js';
import { parseRupiah } from '../utils/rupiah.js';

const batchSchema = z.object({
  rows: z
    .array(
      z.object({
        tanggal: z.string().refine(isValidDateStr, 'Tanggal tidak valid'),
        setoran_malam: z.union([z.number(), z.string()]),
        catatan: z.string().max(300).optional().nullable(),
      })
    )
    .min(1, 'Minimal isi satu baris tanggal dan setoran'),
});

class DataLamaController {
  static async list(_req: Request, res: Response): Promise<void> {
    const items = await TutupHariModel.findAllDataLama();
    res.json({ success: true, data: items });
  }

  static async createBatch(req: Request, res: Response): Promise<void> {
    const parsed = batchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(', '),
      });
      return;
    }

    const normalized: Array<{ tanggal: string; setoran_malam: number; catatan?: string | null }> = [];
    for (const row of parsed.data.rows) {
      const setoran = parseRupiah(row.setoran_malam);
      if (setoran === null || setoran < 0) {
        res.status(400).json({
          success: false,
          message: `Nominal setoran pada tanggal ${row.tanggal} tidak valid.`,
        });
        return;
      }
      normalized.push({
        tanggal: row.tanggal,
        setoran_malam: setoran,
        catatan: row.catatan?.trim() || 'Data lama, tanpa rincian pengeluaran',
      });
    }

    const hasil = await TutupHariModel.saveDataLamaBatch(normalized, req.session.user!.id);
    const pesanDilewati =
      hasil.dilewati.length > 0
        ? ` (${hasil.dilewati.length} tanggal dilewati karena sudah punya Tutup Hari lengkap: ${hasil.dilewati.join(', ')})`
        : '';

    res.status(201).json({
      success: true,
      message: `${hasil.tersimpan} baris data lama berhasil disimpan.${pesanDilewati}`,
      data: hasil,
    });
  }

  static async delete(req: Request, res: Response): Promise<void> {
    const rawId = req.params.id;
    if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
      res.status(400).json({ success: false, message: 'ID tidak valid.' });
      return;
    }
    const ok = await TutupHariModel.deleteDataLama(Number(rawId));
    if (!ok) {
      res.status(404).json({ success: false, message: 'Data lama tidak ditemukan.' });
      return;
    }
    res.json({ success: true, message: 'Baris data lama berhasil dihapus.' });
  }
}

export default DataLamaController;
