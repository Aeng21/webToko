import { RowDataPacket, ResultSetHeader } from 'mysql2';
import db from '../config/database.js';
import KejadianModel, { Kejadian } from './kejadianModel.js';

export interface SupplierWithSaldo {
  id: number;
  nama: string;
  kontak: string | null;
  alamat: string | null;
  utang_awal: number;
  catatan: string | null;
  aktif: boolean;
  total_kulakan_utang: number;
  total_bayar_utang: number;
  sisa_utang: number;
  jatuh_tempo_terdekat: string | null;
}

function mapSupplierRow(row: RowDataPacket): SupplierWithSaldo {
  const utangAwal = Number(row.utang_awal || 0);
  const totalUtang = Number(row.total_kulakan_utang || 0);
  const totalBayar = Number(row.total_bayar_utang || 0);
  const sisa = utangAwal + totalUtang - totalBayar;
  return {
    id: Number(row.id),
    nama: String(row.nama),
    kontak: row.kontak ? String(row.kontak) : null,
    alamat: row.alamat ? String(row.alamat) : null,
    utang_awal: utangAwal,
    catatan: row.catatan ? String(row.catatan) : null,
    aktif: Boolean(row.aktif),
    total_kulakan_utang: totalUtang,
    total_bayar_utang: totalBayar,
    sisa_utang: sisa,
    jatuh_tempo_terdekat: sisa > 0 && row.jatuh_tempo_terdekat ? String(row.jatuh_tempo_terdekat) : null,
  };
}

class SupplierModel {
  static async findAllWithSaldo(hanyaAktif = true): Promise<SupplierWithSaldo[]> {
    const where = hanyaAktif ? 'WHERE s.aktif = 1' : '';
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT s.*,
              COALESCE(SUM(CASE WHEN k.jenis = 'KULAKAN_UTANG' AND k.status = 'TERKONFIRMASI' THEN k.jumlah ELSE 0 END), 0) AS total_kulakan_utang,
              COALESCE(SUM(CASE WHEN k.jenis = 'BAYAR_UTANG' AND k.status = 'TERKONFIRMASI' THEN k.jumlah ELSE 0 END), 0) AS total_bayar_utang,
              MIN(CASE WHEN k.jenis = 'KULAKAN_UTANG' AND k.status = 'TERKONFIRMASI' AND k.jatuh_tempo IS NOT NULL THEN k.jatuh_tempo ELSE NULL END) AS jatuh_tempo_terdekat
       FROM supplier s
       LEFT JOIN kejadian k ON k.supplier_id = s.id
       ${where}
       GROUP BY s.id
       ORDER BY (s.utang_awal
                 + COALESCE(SUM(CASE WHEN k.jenis = 'KULAKAN_UTANG' AND k.status = 'TERKONFIRMASI' THEN k.jumlah ELSE 0 END), 0)
                 - COALESCE(SUM(CASE WHEN k.jenis = 'BAYAR_UTANG' AND k.status = 'TERKONFIRMASI' THEN k.jumlah ELSE 0 END), 0)) DESC,
                s.nama ASC`
    );
    return rows.map(mapSupplierRow);
  }

  static async findByIdWithRiwayat(id: number): Promise<{ supplier: SupplierWithSaldo; riwayat: Kejadian[] } | undefined> {
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT s.*,
              COALESCE(SUM(CASE WHEN k.jenis = 'KULAKAN_UTANG' AND k.status = 'TERKONFIRMASI' THEN k.jumlah ELSE 0 END), 0) AS total_kulakan_utang,
              COALESCE(SUM(CASE WHEN k.jenis = 'BAYAR_UTANG' AND k.status = 'TERKONFIRMASI' THEN k.jumlah ELSE 0 END), 0) AS total_bayar_utang,
              MIN(CASE WHEN k.jenis = 'KULAKAN_UTANG' AND k.status = 'TERKONFIRMASI' AND k.jatuh_tempo IS NOT NULL THEN k.jatuh_tempo ELSE NULL END) AS jatuh_tempo_terdekat
       FROM supplier s
       LEFT JOIN kejadian k ON k.supplier_id = s.id
       WHERE s.id = ?
       GROUP BY s.id
       LIMIT 1`,
      [id]
    );
    if (rows.length === 0) return undefined;
    const supplier = mapSupplierRow(rows[0]);
    const riwayat = await KejadianModel.findAll({ supplier_id: id });
    return { supplier, riwayat };
  }

  static async create(data: {
    nama: string;
    kontak?: string | null;
    alamat?: string | null;
    utang_awal?: number;
    catatan?: string | null;
  }): Promise<number> {
    const [result] = await db.query<ResultSetHeader>(
      `INSERT INTO supplier (nama, kontak, alamat, utang_awal, catatan)
       VALUES (?, ?, ?, ?, ?)`,
      [data.nama, data.kontak ?? null, data.alamat ?? null, data.utang_awal ?? 0, data.catatan ?? null]
    );
    return result.insertId;
  }

  static async update(
    id: number,
    data: {
      nama: string;
      kontak?: string | null;
      alamat?: string | null;
      utang_awal?: number;
      catatan?: string | null;
    }
  ): Promise<boolean> {
    const [result] = await db.query<ResultSetHeader>(
      `UPDATE supplier SET nama = ?, kontak = ?, alamat = ?, utang_awal = ?, catatan = ? WHERE id = ?`,
      [data.nama, data.kontak ?? null, data.alamat ?? null, data.utang_awal ?? 0, data.catatan ?? null, id]
    );
    return result.affectedRows > 0;
  }

  static async softDelete(id: number): Promise<boolean> {
    const [result] = await db.query<ResultSetHeader>(
      'UPDATE supplier SET aktif = 0 WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }
}

export default SupplierModel;
