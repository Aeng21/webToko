import { RowDataPacket, ResultSetHeader } from 'mysql2';
import db from '../config/database.js';
import KejadianModel, { Kejadian } from './kejadianModel.js';

export interface PembeliWithSaldo {
  id: number;
  nama: string;
  kontak: string | null;
  kasbon_awal: number;
  catatan: string | null;
  aktif: boolean;
  total_kasbon_baru: number;
  total_pelunasan: number;
  sisa_kasbon: number;
}

function mapPembeliRow(row: RowDataPacket): PembeliWithSaldo {
  const kasbonAwal = Number(row.kasbon_awal || 0);
  const totalBaru = Number(row.total_kasbon_baru || 0);
  const totalLunas = Number(row.total_pelunasan || 0);
  return {
    id: Number(row.id),
    nama: String(row.nama),
    kontak: row.kontak ? String(row.kontak) : null,
    kasbon_awal: kasbonAwal,
    catatan: row.catatan ? String(row.catatan) : null,
    aktif: Boolean(row.aktif),
    total_kasbon_baru: totalBaru,
    total_pelunasan: totalLunas,
    sisa_kasbon: kasbonAwal + totalBaru - totalLunas,
  };
}

class PembeliModel {
  static async findAllWithSaldo(hanyaAktif = true): Promise<PembeliWithSaldo[]> {
    const where = hanyaAktif ? 'WHERE p.aktif = 1' : '';
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT p.*,
              COALESCE(SUM(CASE WHEN k.jenis = 'KASBON_BARU' AND k.status = 'TERKONFIRMASI' THEN k.jumlah ELSE 0 END), 0) AS total_kasbon_baru,
              COALESCE(SUM(CASE WHEN k.jenis = 'PELUNASAN_KASBON' AND k.status = 'TERKONFIRMASI' THEN k.jumlah ELSE 0 END), 0) AS total_pelunasan
       FROM pembeli p
       LEFT JOIN kejadian k ON k.pembeli_id = p.id
       ${where}
       GROUP BY p.id
       ORDER BY (p.kasbon_awal
                 + COALESCE(SUM(CASE WHEN k.jenis = 'KASBON_BARU' AND k.status = 'TERKONFIRMASI' THEN k.jumlah ELSE 0 END), 0)
                 - COALESCE(SUM(CASE WHEN k.jenis = 'PELUNASAN_KASBON' AND k.status = 'TERKONFIRMASI' THEN k.jumlah ELSE 0 END), 0)) DESC,
                p.nama ASC`
    );
    return rows.map(mapPembeliRow);
  }

  static async findByIdWithRiwayat(id: number): Promise<{ pembeli: PembeliWithSaldo; riwayat: Kejadian[] } | undefined> {
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT p.*,
              COALESCE(SUM(CASE WHEN k.jenis = 'KASBON_BARU' AND k.status = 'TERKONFIRMASI' THEN k.jumlah ELSE 0 END), 0) AS total_kasbon_baru,
              COALESCE(SUM(CASE WHEN k.jenis = 'PELUNASAN_KASBON' AND k.status = 'TERKONFIRMASI' THEN k.jumlah ELSE 0 END), 0) AS total_pelunasan
       FROM pembeli p
       LEFT JOIN kejadian k ON k.pembeli_id = p.id
       WHERE p.id = ?
       GROUP BY p.id
       LIMIT 1`,
      [id]
    );
    if (rows.length === 0) return undefined;
    const pembeli = mapPembeliRow(rows[0]);
    const riwayat = await KejadianModel.findAll({ pembeli_id: id });
    return { pembeli, riwayat };
  }

  static async create(data: {
    nama: string;
    kontak?: string | null;
    kasbon_awal?: number;
    catatan?: string | null;
  }): Promise<number> {
    const [result] = await db.query<ResultSetHeader>(
      `INSERT INTO pembeli (nama, kontak, kasbon_awal, catatan) VALUES (?, ?, ?, ?)`,
      [data.nama, data.kontak ?? null, data.kasbon_awal ?? 0, data.catatan ?? null]
    );
    return result.insertId;
  }

  static async update(
    id: number,
    data: {
      nama: string;
      kontak?: string | null;
      kasbon_awal?: number;
      catatan?: string | null;
    }
  ): Promise<boolean> {
    const [result] = await db.query<ResultSetHeader>(
      `UPDATE pembeli SET nama = ?, kontak = ?, kasbon_awal = ?, catatan = ? WHERE id = ?`,
      [data.nama, data.kontak ?? null, data.kasbon_awal ?? 0, data.catatan ?? null, id]
    );
    return result.affectedRows > 0;
  }

  static async softDelete(id: number): Promise<boolean> {
    const [result] = await db.query<ResultSetHeader>(
      'UPDATE pembeli SET aktif = 0 WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }
}

export default PembeliModel;
