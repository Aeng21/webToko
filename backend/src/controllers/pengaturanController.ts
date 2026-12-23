import { Request, Response } from 'express';
import { z } from 'zod';
import PengaturanModel from '../models/pengaturanModel.js';
import { parseRupiah } from '../utils/rupiah.js';

const pengaturanSchema = z.object({
  nama_toko: z.string().trim().min(1, 'Nama toko wajib diisi').max(100),
  fitur_kasbon_aktif: z.union([z.boolean(), z.string(), z.number()]).transform((v) =>
    v === true || v === 'true' || v === '1' || v === 1
  ),
  periode_bobot_bulan: z.coerce.number().int().min(1).max(24),
  margin_manual_persen: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === null || v === undefined || String(v).trim() === '') return null;
      const num = Number(String(v).replace(',', '.'));
      return Number.isFinite(num) ? num : NaN;
    })
    .refine((v) => v === null || (!Number.isNaN(v) && v >= 0 && v <= 99), {
      message: 'Margin manual harus antara 0 sampai 99 persen',
    }),
  receh_awal_laci: z.union([z.number(), z.string()]),
  saldo_awal_kas_ibu: z.union([z.number(), z.string()]),
  saldo_awal_qris: z.union([z.number(), z.string()]),
});

class PengaturanController {
  static async get(_req: Request, res: Response): Promise<void> {
    const data = await PengaturanModel.get();
    res.json({ success: true, data });
  }

  static async update(req: Request, res: Response): Promise<void> {
    const parsed = pengaturanSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(', '),
      });
      return;
    }

    const recehAwal = parseRupiah(parsed.data.receh_awal_laci);
    const kasIbuAwal = parseRupiah(parsed.data.saldo_awal_kas_ibu);
    const qrisAwal = parseRupiah(parsed.data.saldo_awal_qris);

    if (recehAwal === null || recehAwal < 0 || kasIbuAwal === null || qrisAwal === null || qrisAwal < 0) {
      res.status(400).json({
        success: false,
        message: 'Nominal saldo awal harus berupa angka Rupiah yang valid.',
      });
      return;
    }

    const updated = await PengaturanModel.update({
      nama_toko: parsed.data.nama_toko,
      fitur_kasbon_aktif: parsed.data.fitur_kasbon_aktif,
      periode_bobot_bulan: parsed.data.periode_bobot_bulan,
      margin_manual_persen: parsed.data.margin_manual_persen,
      receh_awal_laci: recehAwal,
      saldo_awal_kas_ibu: kasIbuAwal,
      saldo_awal_qris: qrisAwal,
    });

    res.json({
      success: true,
      message: 'Pengaturan toko berhasil disimpan.',
      data: updated,
    });
  }
}

export default PengaturanController;
