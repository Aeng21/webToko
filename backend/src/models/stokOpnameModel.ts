import { RowDataPacket, ResultSetHeader } from 'mysql2';
import db from '../config/database.js';

export interface StokOpname {
  id: number;
  tanggal: string;
  nilai_aktual: number;
  nilai_perkiraan_saat_itu: number | null;
  selisih: number | null;
  catatan: string | null;
  dibuat_oleh: number;
  dibuat_oleh_nama?: string;
  dibuat_pada: string;
}

function mapRow(r: RowDataPacket): StokOpname {
  return {
    id: Number(r.id),
    tanggal: String(r.tanggal),
    nilai_aktual: Number(r.nilai_aktual),
    nilai_perkiraan_saat_itu:
      r.nilai_perkiraan_saat_itu === null || r.nilai_perkiraan_saat_itu === undefined
        ? null
        : Number(r.nilai_perkiraan_saat_itu),
    selisih: r.selisih === null || r.selisih === undefined ? null : Number(r.selisih),
    catatan: r.catatan ? String(r.catatan) : null,
    dibuat_oleh: Number(r.dibuat_oleh),
    dibuat_oleh_nama: r.dibuat_oleh_nama ? String(r.dibuat_oleh_nama) : undefined,
    dibuat_pada: String(r.dibuat_pada),
  };
}

class StokOpnameModel {
  static async findAll(): Promise<StokOpname[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT so.*, u.nama_lengkap AS dibuat_oleh_nama
       FROM stok_opname so
       LEFT JOIN pengguna u ON u.id = so.dibuat_oleh
       ORDER BY so.tanggal DESC`
    );
    return rows.map(mapRow);
  }

  static async findTerakhirSebelumAtauPada(tanggal: string, eksklusif = false): Promise<StokOpname | undefined> {
    const op = eksklusif ? '<' : '<=';
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT so.*, u.nama_lengkap AS dibuat_oleh_nama
       FROM stok_opname so
       LEFT JOIN pengguna u ON u.id = so.dibuat_oleh
       WHERE so.tanggal ${op} ?
       ORDER BY so.tanggal DESC
       LIMIT 1`,
      [tanggal]
    );
    return rows.length > 0 ? mapRow(rows[0]) : undefined;
  }

  static async upsert(input: {
    tanggal: string;
    nilai_aktual: number;
    nilai_perkiraan_saat_itu: number | null;
    selisih: number | null;
    catatan?: string | null;
    dibuat_oleh: number;
  }): Promise<number> {
    const [result] = await db.query<ResultSetHeader>(
      `INSERT INTO stok_opname (
         tanggal, nilai_aktual, nilai_perkiraan_saat_itu, selisih, catatan, dibuat_oleh
       ) VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         nilai_aktual = VALUES(nilai_aktual),
         nilai_perkiraan_saat_itu = VALUES(nilai_perkiraan_saat_itu),
         selisih = VALUES(selisih),
         catatan = VALUES(catatan)`,
      [
        input.tanggal,
        input.nilai_aktual,
        input.nilai_perkiraan_saat_itu,
        input.selisih,
        input.catatan ?? null,
        input.dibuat_oleh,
      ]
    );
    return result.insertId;
  }

  static async delete(id: number): Promise<boolean> {
    const [result] = await db.query<ResultSetHeader>(
      'DELETE FROM stok_opname WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }
}

export default StokOpnameModel;
