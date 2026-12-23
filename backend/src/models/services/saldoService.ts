import { RowDataPacket } from 'mysql2';
import db from '../../config/database.js';
import PengaturanModel from '../pengaturanModel.js';
import { JenisKejadian, Kantong, StatusKejadian } from '../../config/constants.js';

export interface MutasiSaldoInput {
  jenis: JenisKejadian;
  jumlah: number;
  dari_kantong: Kantong | null;
  ke_kantong: Kantong | null;
  status: StatusKejadian;
}

export interface InputHitungSaldo {
  receh_awal_laci: number;
  receh_tutup_hari_terakhir: number | null;
  saldo_awal_kas_ibu: number;
  saldo_awal_qris: number;
  total_utang_awal_supplier: number;
  total_kasbon_awal_pembeli: number;
  mutasi: MutasiSaldoInput[];
}

export interface HasilSaldoKantong {
  laci: number;
  kas_ibu: number;
  qris: number;
  total_uang_tunai_dan_qris: number;
  sisa_utang_supplier: number;
  sisa_kasbon_pembeli: number;
}

/**
 * Fungsi murni (unit-tested) untuk menghitung saldo seluruh kantong uang,
 * sisa utang supplier, dan sisa kasbon pembeli.
 */
export function hitungSaldoKantong(input: InputHitungSaldo): HasilSaldoKantong {
  const valid = input.mutasi.filter((m) => m.status === 'TERKONFIRMASI');

  const laci =
    input.receh_tutup_hari_terakhir !== null
      ? input.receh_tutup_hari_terakhir
      : input.receh_awal_laci;

  let kasIbu = input.saldo_awal_kas_ibu;
  let qris = input.saldo_awal_qris;
  let utangSupplier = input.total_utang_awal_supplier;
  let kasbonPembeli = input.total_kasbon_awal_pembeli;

  for (const m of valid) {
    if (m.ke_kantong === 'KAS_IBU') kasIbu += m.jumlah;
    if (m.dari_kantong === 'KAS_IBU') kasIbu -= m.jumlah;

    if (m.ke_kantong === 'QRIS') qris += m.jumlah;
    if (m.dari_kantong === 'QRIS') qris -= m.jumlah;

    if (m.jenis === 'KULAKAN_UTANG') utangSupplier += m.jumlah;
    if (m.jenis === 'BAYAR_UTANG') utangSupplier -= m.jumlah;

    if (m.jenis === 'KASBON_BARU') kasbonPembeli += m.jumlah;
    if (m.jenis === 'PELUNASAN_KASBON') kasbonPembeli -= m.jumlah;
  }

  return {
    laci,
    kas_ibu: kasIbu,
    qris,
    total_uang_tunai_dan_qris: laci + kasIbu + qris,
    sisa_utang_supplier: utangSupplier,
    sisa_kasbon_pembeli: kasbonPembeli,
  };
}

/**
 * Hitung saldo kantong aktual dari database (sampai tanggal tertentu, atau seluruh waktu).
 */
export async function getSaldoKantongDariDb(sampaiTanggal?: string): Promise<HasilSaldoKantong> {
  const pengaturan = await PengaturanModel.get();
  const filterTgl = sampaiTanggal ? 'AND tanggal <= ?' : '';
  const paramsTgl = sampaiTanggal ? [sampaiTanggal] : [];

  const [lastTutupRows] = await db.query<RowDataPacket[]>(
    `SELECT receh_ditinggal FROM tutup_hari
     WHERE is_data_lama = 0 ${filterTgl}
     ORDER BY tanggal DESC
     LIMIT 1`,
    paramsTgl
  );
  const recehTerakhir = lastTutupRows.length > 0 ? Number(lastTutupRows[0].receh_ditinggal) : null;

  const [utangAwalRows] = await db.query<RowDataPacket[]>(
    'SELECT COALESCE(SUM(utang_awal), 0) AS total FROM supplier WHERE aktif = 1'
  );
  const [kasbonAwalRows] = await db.query<RowDataPacket[]>(
    'SELECT COALESCE(SUM(kasbon_awal), 0) AS total FROM pembeli WHERE aktif = 1'
  );

  const [mutasiRows] = await db.query<RowDataPacket[]>(
    `SELECT jenis, jumlah, dari_kantong, ke_kantong, status
     FROM kejadian
     WHERE status = 'TERKONFIRMASI' ${filterTgl}`,
    paramsTgl
  );

  return hitungSaldoKantong({
    receh_awal_laci: pengaturan.receh_awal_laci,
    receh_tutup_hari_terakhir: recehTerakhir,
    saldo_awal_kas_ibu: pengaturan.saldo_awal_kas_ibu,
    saldo_awal_qris: pengaturan.saldo_awal_qris,
    total_utang_awal_supplier: Number(utangAwalRows[0]?.total || 0),
    total_kasbon_awal_pembeli: Number(kasbonAwalRows[0]?.total || 0),
    mutasi: mutasiRows.map((r) => ({
      jenis: r.jenis as JenisKejadian,
      jumlah: Number(r.jumlah),
      dari_kantong: (r.dari_kantong as Kantong) || null,
      ke_kantong: (r.ke_kantong as Kantong) || null,
      status: r.status as StatusKejadian,
    })),
  });
}
