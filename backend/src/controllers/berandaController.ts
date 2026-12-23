import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
import db from '../config/database.js';
import TutupHariModel from '../models/tutupHariModel.js';
import KejadianModel from '../models/kejadianModel.js';
import PengaturanModel from '../models/pengaturanModel.js';
import { hitungPenjualanHarian } from '../models/services/penjualanService.js';
import { addDaysWib, getTodayWib } from '../utils/dateWib.js';

class BerandaController {
  static async getRingkasan(_req: Request, res: Response): Promise<void> {
    const hariIni = getTodayWib();
    const batas7Hari = addDaysWib(hariIni, 7);

    const pengaturan = await PengaturanModel.get();
    const tutupHariIni = await TutupHariModel.findByTanggal(hariIni);
    const recehKemarin = await TutupHariModel.getRecehSebelumnya(hariIni);
    const kejadianHariIni = await KejadianModel.findAll({ tanggal: hariIni });

    const hitunganHariIni = tutupHariIni
      ? hitungPenjualanHarian({
          receh_ditinggal_kemarin: recehKemarin,
          uang_dibawa_pagi: tutupHariIni.uang_dibawa_pagi,
          setoran_malam: tutupHariIni.setoran_malam,
          receh_ditinggal_hari_ini: tutupHariIni.receh_ditinggal,
          kejadian_hari_ini: kejadianHariIni,
        })
      : null;

    const hariBelumDitutup = await TutupHariModel.findHariBelumDitutup(hariIni, 14);

    // Utang supplier yang jatuh tempo dalam 7 hari ke depan (atau sudah lewat)
    // Hanya tampilkan dari supplier yang memang masih punya sisa utang > 0
    const [utangJatuhTempoRows] = await db.query<RowDataPacket[]>(
      `SELECT k.id, k.tanggal, k.jumlah, k.jatuh_tempo, k.catatan,
              s.id AS supplier_id, s.nama AS supplier_nama,
              (
                s.utang_awal
                + COALESCE((SELECT SUM(k2.jumlah) FROM kejadian k2 WHERE k2.supplier_id = s.id AND k2.jenis = 'KULAKAN_UTANG' AND k2.status = 'TERKONFIRMASI'), 0)
                - COALESCE((SELECT SUM(k3.jumlah) FROM kejadian k3 WHERE k3.supplier_id = s.id AND k3.jenis = 'BAYAR_UTANG' AND k3.status = 'TERKONFIRMASI'), 0)
              ) AS sisa_utang_supplier
       FROM kejadian k
       JOIN supplier s ON s.id = k.supplier_id
       WHERE k.jenis = 'KULAKAN_UTANG'
         AND k.status = 'TERKONFIRMASI'
         AND k.jatuh_tempo IS NOT NULL
         AND k.jatuh_tempo <= ?
       HAVING sisa_utang_supplier > 0
       ORDER BY k.jatuh_tempo ASC
       LIMIT 10`,
      [batas7Hari]
    );

    const keluarHariIni = kejadianHariIni
      .filter((k) => k.status === 'TERKONFIRMASI' && k.tutup_hari_id === null && k.jenis !== 'QRIS_MASUK' && k.jenis !== 'KASBON_BARU' && k.jenis !== 'PELUNASAN_KASBON')
      .reduce((sum, k) => sum + k.jumlah, 0);

    res.json({
      success: true,
      data: {
        hari_ini: hariIni,
        pengaturan,
        tutup_hari_ini: tutupHariIni ?? null,
        jumlah_kejadian_hari_ini: kejadianHariIni.filter((k) => k.tutup_hari_id === null).length,
        keluar_hari_ini: keluarHariIni,
        hitungan_hari_ini: hitunganHariIni,
        hari_belum_ditutup: hariBelumDitutup,
        utang_jatuh_tempo: utangJatuhTempoRows.map((r) => ({
          id: Number(r.id),
          tanggal: String(r.tanggal),
          jumlah: Number(r.jumlah),
          jatuh_tempo: String(r.jatuh_tempo),
          catatan: r.catatan ? String(r.catatan) : null,
          supplier_id: Number(r.supplier_id),
          supplier_nama: String(r.supplier_nama),
          sisa_utang_supplier: Number(r.sisa_utang_supplier),
          sudah_lewat: String(r.jatuh_tempo) < hariIni,
        })),
      },
    });
  }
}

export default BerandaController;
