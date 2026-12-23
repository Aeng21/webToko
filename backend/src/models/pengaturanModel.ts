import { RowDataPacket } from 'mysql2';
import db from '../config/database.js';

export interface Pengaturan {
  id: number;
  nama_toko: string;
  fitur_kasbon_aktif: boolean;
  periode_bobot_bulan: number;
  margin_manual_persen: number | null;
  receh_awal_laci: number;
  saldo_awal_kas_ibu: number;
  saldo_awal_qris: number;
  diperbarui_pada: string;
}

function mapRow(row: RowDataPacket): Pengaturan {
  return {
    id: Number(row.id),
    nama_toko: String(row.nama_toko),
    fitur_kasbon_aktif: Boolean(row.fitur_kasbon_aktif),
    periode_bobot_bulan: Number(row.periode_bobot_bulan),
    margin_manual_persen:
      row.margin_manual_persen === null || row.margin_manual_persen === undefined
        ? null
        : Number(row.margin_manual_persen),
    receh_awal_laci: Number(row.receh_awal_laci),
    saldo_awal_kas_ibu: Number(row.saldo_awal_kas_ibu),
    saldo_awal_qris: Number(row.saldo_awal_qris),
    diperbarui_pada: String(row.diperbarui_pada),
  };
}

class PengaturanModel {
  static async get(): Promise<Pengaturan> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM pengaturan WHERE id = 1 LIMIT 1'
    );
    if (rows.length > 0) {
      return mapRow(rows[0]);
    }
    await db.query(
      `INSERT IGNORE INTO pengaturan (id, nama_toko, fitur_kasbon_aktif, periode_bobot_bulan)
       VALUES (1, 'Toko Plastik', 1, 3)`
    );
    const [created] = await db.query<RowDataPacket[]>(
      'SELECT * FROM pengaturan WHERE id = 1 LIMIT 1'
    );
    return mapRow(created[0]);
  }

  static async update(data: {
    nama_toko: string;
    fitur_kasbon_aktif: boolean;
    periode_bobot_bulan: number;
    margin_manual_persen: number | null;
    receh_awal_laci: number;
    saldo_awal_kas_ibu: number;
    saldo_awal_qris: number;
  }): Promise<Pengaturan> {
    await this.get(); // Pastikan baris id = 1 ada
    await db.query(
      `UPDATE pengaturan SET
        nama_toko = ?,
        fitur_kasbon_aktif = ?,
        periode_bobot_bulan = ?,
        margin_manual_persen = ?,
        receh_awal_laci = ?,
        saldo_awal_kas_ibu = ?,
        saldo_awal_qris = ?
       WHERE id = 1`,
      [
        data.nama_toko,
        data.fitur_kasbon_aktif ? 1 : 0,
        data.periode_bobot_bulan,
        data.margin_manual_persen,
        data.receh_awal_laci,
        data.saldo_awal_kas_ibu,
        data.saldo_awal_qris,
      ]
    );
    return this.get();
  }
}

export default PengaturanModel;
