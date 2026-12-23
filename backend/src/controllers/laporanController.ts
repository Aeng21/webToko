import { Request, Response } from 'express';
import {
  eksporLaporanCsv,
  eksporLaporanExcel,
  generateLaporan,
} from '../models/services/laporanService.js';
import {
  getMonthRangeWib,
  getTodayWib,
  getWeekRangeWib,
  isValidDateStr,
} from '../utils/dateWib.js';

function resolveRange(query: Request['query']): { dari: string; sampai: string; mode: string } {
  const mode = typeof query.mode === 'string' ? query.mode : 'mingguan';
  const tanggal =
    typeof query.tanggal === 'string' && isValidDateStr(query.tanggal)
      ? query.tanggal
      : getTodayWib();

  if (mode === 'harian') {
    return { dari: tanggal, sampai: tanggal, mode: 'harian' };
  }
  if (mode === 'mingguan') {
    const { dari, sampai } = getWeekRangeWib(tanggal);
    return { dari, sampai, mode: 'mingguan' };
  }
  if (mode === 'bulanan') {
    const bulan =
      typeof query.bulan === 'string' && /^\d{4}-\d{2}$/.test(query.bulan)
        ? query.bulan
        : tanggal.slice(0, 7);
    const { dari, sampai } = getMonthRangeWib(bulan);
    return { dari, sampai, mode: 'bulanan' };
  }

  // Rentang bebas
  const dari =
    typeof query.dari === 'string' && isValidDateStr(query.dari) ? query.dari : tanggal;
  const sampai =
    typeof query.sampai === 'string' && isValidDateStr(query.sampai) ? query.sampai : tanggal;
  return { dari: dari <= sampai ? dari : sampai, sampai: dari <= sampai ? sampai : dari, mode: 'kustom' };
}

class LaporanController {
  static async get(req: Request, res: Response): Promise<void> {
    const { dari, sampai, mode } = resolveRange(req.query);
    const laporan = await generateLaporan(dari, sampai, mode);
    res.json({ success: true, data: laporan });
  }

  static async ekspor(req: Request, res: Response): Promise<void> {
    const { dari, sampai, mode } = resolveRange(req.query);
    const format = typeof req.query.format === 'string' ? req.query.format.toLowerCase() : 'csv';
    const laporan = await generateLaporan(dari, sampai, mode);

    if (format === 'xlsx' || format === 'excel') {
      const buffer = await eksporLaporanExcel(laporan);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="laporan-toko-${dari}-sd-${sampai}.xlsx"`
      );
      res.send(buffer);
      return;
    }

    const csv = eksporLaporanCsv(laporan);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="laporan-toko-${dari}-sd-${sampai}.csv"`
    );
    res.send(csv);
  }
}

export default LaporanController;
