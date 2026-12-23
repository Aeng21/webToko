import { Request, Response } from 'express';
import { z } from 'zod';
import StokOpnameModel from '../models/stokOpnameModel.js';
import {
  getPerkiraanStokDariDb,
  hitungSelisihOpname,
} from '../models/services/stokOpnameService.js';
import { getTodayWib, isValidDateStr } from '../utils/dateWib.js';
import { parseRupiah } from '../utils/rupiah.js';

const opnameSchema = z.object({
  tanggal: z.string().refine(isValidDateStr, 'Tanggal opname tidak valid'),
  nilai_aktual: z.union([z.number(), z.string()]),
  catatan: z.string().max(500).optional().nullable(),
});

class StokOpnameController {
  static async getRingkasan(_req: Request, res: Response): Promise<void> {
    const hariIni = getTodayWib();
    const [ringkasan, riwayat] = await Promise.all([
      getPerkiraanStokDariDb(hariIni, false),
      StokOpnameModel.findAll(),
    ]);

    res.json({
      success: true,
      data: {
        ...ringkasan,
        riwayat,
      },
    });
  }

  static async create(req: Request, res: Response): Promise<void> {
    const parsed = opnameSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(', '),
      });
      return;
    }

    const nilaiAktual = parseRupiah(parsed.data.nilai_aktual);
    if (nilaiAktual === null || nilaiAktual < 0) {
      res.status(400).json({
        success: false,
        message: 'Nilai stok hasil hitung harus angka >= 0.',
      });
      return;
    }

    // Hitung perkiraan nilai barang tepat sebelum opname tanggal ini
    const sebelum = await getPerkiraanStokDariDb(parsed.data.tanggal, true);
    const perkiraanSaatItu = sebelum.opname_terakhir
      ? sebelum.perkiraan.perkiraan_nilai_barang
      : null;
    const selisih =
      perkiraanSaatItu !== null ? hitungSelisihOpname(nilaiAktual, perkiraanSaatItu) : null;

    await StokOpnameModel.upsert({
      tanggal: parsed.data.tanggal,
      nilai_aktual: nilaiAktual,
      nilai_perkiraan_saat_itu: perkiraanSaatItu,
      selisih,
      catatan: parsed.data.catatan?.trim() || null,
      dibuat_oleh: req.session.user!.id,
    });

    res.status(201).json({
      success: true,
      message: 'Hasil stok opname berhasil disimpan.',
      data: {
        tanggal: parsed.data.tanggal,
        nilai_aktual: nilaiAktual,
        nilai_perkiraan_saat_itu: perkiraanSaatItu,
        selisih,
      },
    });
  }

  static async delete(req: Request, res: Response): Promise<void> {
    const rawId = req.params.id;
    if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
      res.status(400).json({ success: false, message: 'ID tidak valid.' });
      return;
    }
    const ok = await StokOpnameModel.delete(Number(rawId));
    if (!ok) {
      res.status(404).json({ success: false, message: 'Data opname tidak ditemukan.' });
      return;
    }
    res.json({ success: true, message: 'Data stok opname dihapus.' });
  }
}

export default StokOpnameController;
