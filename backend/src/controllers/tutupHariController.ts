import { Request, Response } from 'express';
import { z } from 'zod';
import TutupHariModel from '../models/tutupHariModel.js';
import KejadianModel from '../models/kejadianModel.js';
import { hitungPenjualanHarian } from '../models/services/penjualanService.js';
import { getTodayWib, isValidDateStr } from '../utils/dateWib.js';
import { parseRupiah } from '../utils/rupiah.js';

const saveTutupHariSchema = z.object({
  tanggal: z.string().refine(isValidDateStr, 'Format tanggal tidak valid (YYYY-MM-DD)'),
  uang_dibawa_pagi: z.union([z.number(), z.string()]),
  setoran_malam: z.union([z.number(), z.string()]),
  receh_ditinggal: z.union([z.number(), z.string()]),
  status: z.enum(['TERBUKA', 'DITUTUP']).default('DITUTUP'),
  catatan: z.string().max(500).optional().nullable(),
});

class TutupHariController {
  static async getByTanggal(req: Request, res: Response): Promise<void> {
    const rawTanggal = typeof req.query.tanggal === 'string' ? req.query.tanggal : getTodayWib();
    if (!isValidDateStr(rawTanggal)) {
      res.status(400).json({ success: false, message: 'Format tanggal tidak valid.' });
      return;
    }

    const record = await TutupHariModel.findByTanggal(rawTanggal);
    const recehKemarin = await TutupHariModel.getRecehSebelumnya(rawTanggal);
    const semuaKejadian = await KejadianModel.findAll({ tanggal: rawTanggal });

    // Kejadian manual (di luar mutasi otomatis BAWA_PAGI & SETORAN_MALAM milik Tutup Hari)
    const kejadianManual = semuaKejadian.filter((k) => k.tutup_hari_id === null);

    const uangDibawaPagi = record ? record.uang_dibawa_pagi : 0;
    const setoranMalam = record ? record.setoran_malam : 0;
    const recehHariIni = record ? record.receh_ditinggal : recehKemarin;

    const hitungan = hitungPenjualanHarian({
      receh_ditinggal_kemarin: recehKemarin,
      uang_dibawa_pagi: uangDibawaPagi,
      setoran_malam: setoranMalam,
      receh_ditinggal_hari_ini: recehHariIni,
      kejadian_hari_ini: semuaKejadian,
    });

    res.json({
      success: true,
      data: {
        tanggal: rawTanggal,
        tutup_hari: record ?? null,
        receh_ditinggal_kemarin: recehKemarin,
        default_receh_ditinggal: recehHariIni,
        kejadian_hari_ini: kejadianManual,
        hitungan,
      },
    });
  }

  static async save(req: Request, res: Response): Promise<void> {
    const parsed = saveTutupHariSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues.map((i) => i.message).join(', '),
      });
      return;
    }

    const uangPagi = parseRupiah(parsed.data.uang_dibawa_pagi);
    const setoranMalam = parseRupiah(parsed.data.setoran_malam);
    const recehDitinggal = parseRupiah(parsed.data.receh_ditinggal);

    if (
      uangPagi === null || uangPagi < 0 ||
      setoranMalam === null || setoranMalam < 0 ||
      recehDitinggal === null || recehDitinggal < 0
    ) {
      res.status(400).json({
        success: false,
        message: 'Uang dibawa pagi, setoran malam, dan receh ditinggal harus berupa angka >= 0.',
      });
      return;
    }

    const userId = req.session.user!.id;
    const saved = await TutupHariModel.saveAndSync({
      tanggal: parsed.data.tanggal,
      uang_dibawa_pagi: uangPagi,
      setoran_malam: setoranMalam,
      receh_ditinggal: recehDitinggal,
      status: parsed.data.status,
      catatan: parsed.data.catatan?.trim() || null,
      dibuat_oleh: userId,
    });

    const recehKemarin = await TutupHariModel.getRecehSebelumnya(saved.tanggal);
    const semuaKejadian = await KejadianModel.findAll({ tanggal: saved.tanggal });
    const hitungan = hitungPenjualanHarian({
      receh_ditinggal_kemarin: recehKemarin,
      uang_dibawa_pagi: saved.uang_dibawa_pagi,
      setoran_malam: saved.setoran_malam,
      receh_ditinggal_hari_ini: saved.receh_ditinggal,
      kejadian_hari_ini: semuaKejadian,
    });

    res.json({
      success: true,
      message:
        saved.status === 'DITUTUP'
          ? 'Tutup Hari berhasil disimpan dan hari telah ditutup.'
          : 'Catatan Tutup Hari berhasil disimpan (status masih terbuka).',
      data: {
        tutup_hari: saved,
        receh_ditinggal_kemarin: recehKemarin,
        hitungan,
      },
    });
  }
}

export default TutupHariController;
