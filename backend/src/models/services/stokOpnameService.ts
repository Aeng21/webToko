import { RowDataPacket } from 'mysql2';
import db from '../../config/database.js';
import StokOpnameModel, { StokOpname } from '../stokOpnameModel.js';
import TutupHariModel from '../tutupHariModel.js';
import KejadianModel from '../kejadianModel.js';
import { hitungPenjualanHarian } from './penjualanService.js';
import { getMarginRata2DariDb, HasilMarginRata2 } from './labaService.js';
import { getTodayWib } from '../../utils/dateWib.js';

export interface HasilPerkiraanStok {
  nilai_opname_terakhir: number;
  tanggal_opname_terakhir: string | null;
  total_kulakan_sejak_opname: number;
  total_penjualan_sejak_opname: number;
  total_hpp_perkiraan_sejak_opname: number;
  perkiraan_nilai_barang: number;
}

/**
 * Rumus Perkiraan Nilai Barang di Rak (02_SOLUSI_TOKO.md bagian 5):
 *   perkiraan_nilai_barang = nilai_opname_terakhir + kulakan_sejak_itu - hpp_perkiraan_sejak_itu
 */
export function hitungPerkiraanNilaiBarang(input: {
  nilai_opname_terakhir: number;
  total_kulakan_sejak_opname: number;
  total_hpp_perkiraan_sejak_opname: number;
}): number {
  return (
    input.nilai_opname_terakhir +
    input.total_kulakan_sejak_opname -
    input.total_hpp_perkiraan_sejak_opname
  );
}

export function hitungSelisihOpname(nilai_aktual: number, nilai_perkiraan: number): number {
  return nilai_aktual - nilai_perkiraan;
}

/**
 * Hitung perkiraan nilai barang sampai tanggal acuan berdasarkan opname terakhir
 * sebelum tanggal acuan (jika untuk catat opname baru: eksklusif=true; jika ringkasan saat ini: eksklusif=false).
 */
export async function getPerkiraanStokDariDb(
  sampaiTanggal?: string,
  eksklusifTanggalAcuan = false
): Promise<{
  perkiraan: HasilPerkiraanStok;
  margin_info: HasilMarginRata2;
  opname_terakhir: StokOpname | null;
}> {
  const acuan = sampaiTanggal || getTodayWib();
  const opnameTerakhir = await StokOpnameModel.findTerakhirSebelumAtauPada(acuan, eksklusifTanggalAcuan);
  const marginInfo = await getMarginRata2DariDb(acuan);

  const nilaiOpnameAwal = opnameTerakhir ? opnameTerakhir.nilai_aktual : 0;
  const mulaiSetelah = opnameTerakhir ? opnameTerakhir.tanggal : null;

  // 1. Total kulakan (tunai + utang) sejak setelah opname terakhir s.d. tanggal acuan
  const kulakanSql = mulaiSetelah
    ? `SELECT COALESCE(SUM(jumlah), 0) AS total FROM kejadian
       WHERE status = 'TERKONFIRMASI' AND jenis IN ('KULAKAN_TUNAI', 'KULAKAN_UTANG')
       AND tanggal > ? AND tanggal <= ?`
    : `SELECT COALESCE(SUM(jumlah), 0) AS total FROM kejadian
       WHERE status = 'TERKONFIRMASI' AND jenis IN ('KULAKAN_TUNAI', 'KULAKAN_UTANG')
       AND tanggal <= ?`;
  const kulakanParams = mulaiSetelah ? [mulaiSetelah, acuan] : [acuan];
  const [kulakanRows] = await db.query<RowDataPacket[]>(kulakanSql, kulakanParams);
  const totalKulakan = Number(kulakanRows[0]?.total || 0);

  // 2. Total penjualan pasti dari hari-hari yang sudah ditutup setelah opname terakhir s.d. tanggal acuan
  const tutupHariSql = mulaiSetelah
    ? `SELECT * FROM tutup_hari WHERE is_data_lama = 0 AND status = 'DITUTUP'
       AND tanggal > ? AND tanggal <= ? ORDER BY tanggal ASC`
    : `SELECT * FROM tutup_hari WHERE is_data_lama = 0 AND status = 'DITUTUP'
       AND tanggal <= ? ORDER BY tanggal ASC`;
  const tutupHariParams = mulaiSetelah ? [mulaiSetelah, acuan] : [acuan];
  const [tutupRows] = await db.query<RowDataPacket[]>(tutupHariSql, tutupHariParams);

  let totalPenjualan = 0;
  for (const th of tutupRows) {
    const tgl = String(th.tanggal);
    const recehKemarin = await TutupHariModel.getRecehSebelumnya(tgl);
    const kejadianHari = await KejadianModel.findAll({ tanggal: tgl, status: 'TERKONFIRMASI' });
    const h = hitungPenjualanHarian({
      receh_ditinggal_kemarin: recehKemarin,
      uang_dibawa_pagi: Number(th.uang_dibawa_pagi),
      setoran_malam: Number(th.setoran_malam),
      receh_ditinggal_hari_ini: Number(th.receh_ditinggal),
      kejadian_hari_ini: kejadianHari,
    });
    totalPenjualan += h.penjualan_total;
  }

  const totalHppPerkiraan = Math.round(totalPenjualan * (1 - marginInfo.margin_rata2));
  const perkiraanNilaiBarang = hitungPerkiraanNilaiBarang({
    nilai_opname_terakhir: nilaiOpnameAwal,
    total_kulakan_sejak_opname: totalKulakan,
    total_hpp_perkiraan_sejak_opname: totalHppPerkiraan,
  });

  return {
    perkiraan: {
      nilai_opname_terakhir: nilaiOpnameAwal,
      tanggal_opname_terakhir: opnameTerakhir?.tanggal ?? null,
      total_kulakan_sejak_opname: totalKulakan,
      total_penjualan_sejak_opname: totalPenjualan,
      total_hpp_perkiraan_sejak_opname: totalHppPerkiraan,
      perkiraan_nilai_barang: perkiraanNilaiBarang,
    },
    margin_info: marginInfo,
    opname_terakhir: opnameTerakhir ?? null,
  };
}
