import { Request, Response } from 'express';
import {
  parseCsvGeneric,
  parseTanggalFleksibel,
} from '../models/services/csvService.js';
import KejadianModel from '../models/kejadianModel.js';
import { parseRupiah } from '../utils/rupiah.js';

class ImporQrisController {
  /**
   * Langkah 1: Baca header & 10 contoh baris CSV agar user bisa memilih kolom tanggal & jumlah.
   */
  static async preview(req: Request, res: Response): Promise<void> {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'File CSV QRIS wajib diunggah.' });
      return;
    }
    try {
      const parsed = parseCsvGeneric(req.file.buffer);
      res.json({
        success: true,
        data: {
          headers: parsed.headers,
          sample_rows: parsed.rows.slice(0, 10),
          total_baris: parsed.total_baris,
        },
      });
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err instanceof Error ? err.message : 'Gagal membaca file CSV.',
      });
    }
  }

  /**
   * Langkah 2: Impor seluruh baris CSV QRIS berdasarkan pemetaan kolom yang dipilih user.
   */
  static async execute(req: Request, res: Response): Promise<void> {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'File CSV QRIS wajib diunggah.' });
      return;
    }

    const colTanggal = typeof req.body.col_tanggal === 'string' ? req.body.col_tanggal.trim() : '';
    const colJumlah = typeof req.body.col_jumlah === 'string' ? req.body.col_jumlah.trim() : '';
    const colCatatan = typeof req.body.col_catatan === 'string' ? req.body.col_catatan.trim() : '';
    const colRef = typeof req.body.col_ref === 'string' ? req.body.col_ref.trim() : '';

    if (!colTanggal || !colJumlah) {
      res.status(400).json({
        success: false,
        message: 'Kolom tanggal dan kolom jumlah wajib dipilih.',
      });
      return;
    }

    try {
      const { headers, rows } = parseCsvGeneric(req.file.buffer);
      if (!headers.includes(colTanggal) || !headers.includes(colJumlah)) {
        res.status(400).json({
          success: false,
          message: 'Kolom yang dipilih tidak ditemukan di file CSV.',
        });
        return;
      }

      let berhasil = 0;
      let duplikat = 0;
      const gagal: string[] = [];

      for (let i = 0; i < rows.length; i++) {
        const lineNo = i + 2;
        const row = rows[i];
        const tanggal = parseTanggalFleksibel(row[colTanggal] || '');
        const jumlah = parseRupiah(row[colJumlah] || '');
        const catatanRaw = colCatatan && row[colCatatan] ? row[colCatatan].trim() : '';
        const refRaw = colRef && row[colRef] ? row[colRef].trim() : '';

        if (!tanggal) {
          gagal.push(`Baris ${lineNo}: format tanggal tidak dikenali ("${row[colTanggal] || ''}").`);
          continue;
        }
        if (jumlah === null || jumlah <= 0) {
          gagal.push(`Baris ${lineNo}: jumlah tidak valid ("${row[colJumlah] || ''}").`);
          continue;
        }

        const ref = refRaw ? `QRIS:${refRaw}` : null;
        if (ref && (await KejadianModel.existsByReferensi(ref))) {
          duplikat++;
          continue;
        }

        await KejadianModel.create({
          tanggal,
          jenis: 'QRIS_MASUK',
          jumlah,
          dari_kantong: 'PEMBELI',
          ke_kantong: 'QRIS',
          kategori: 'Impor QRIS',
          catatan: catatanRaw || 'Impor dari CSV QRIS',
          referensi_eksternal: ref,
          sumber: 'FORM',
          status: 'TERKONFIRMASI',
          dibuat_oleh: req.session.user!.id,
        });
        berhasil++;
      }

      res.json({
        success: true,
        message: `Impor QRIS selesai: ${berhasil} masuk, ${duplikat} duplikat dilewati, ${gagal.length} gagal.`,
        data: { berhasil, duplikat, gagal },
      });
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err instanceof Error ? err.message : 'Gagal memproses CSV QRIS.',
      });
    }
  }
}

export default ImporQrisController;
