import db from '../config/database.js';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface StokOpname {
  id: number;
  tanggal: string;
  nilai_hitung: number;
  perkiraan_saat_itu: number | null;
  catatan: string | null;
}

class StokOpnameModel {
  static async getAll(): Promise<StokOpname[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT id, tanggal, nilai_hitung, perkiraan_saat_itu, catatan FROM stok_opname ORDER BY tanggal DESC'
    );
    return rows as StokOpname[];
  }

  // Opname terakhir pada/sebelum tanggal (atau sebelum saja kalau sebelumSaja = true)
  static async getTerakhir(tanggal: string, sebelumSaja = false): Promise<StokOpname | undefined> {
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT id, tanggal, nilai_hitung, perkiraan_saat_itu, catatan FROM stok_opname
       WHERE tanggal ${sebelumSaja ? '<' : '<='} ? ORDER BY tanggal DESC LIMIT 1`,
      [tanggal]
    );
    return rows[0] as StokOpname | undefined;
  }

  static async create(data: Omit<StokOpname, 'id'>): Promise<number> {
    const [result] = await db.query<ResultSetHeader>(
      'INSERT INTO stok_opname (tanggal, nilai_hitung, perkiraan_saat_itu, catatan) VALUES (?, ?, ?, ?)',
      [data.tanggal, data.nilai_hitung, data.perkiraan_saat_itu, data.catatan]
    );
    return result.insertId;
  }

  static async delete(id: number): Promise<number> {
    const [result] = await db.query<ResultSetHeader>('DELETE FROM stok_opname WHERE id = ?', [id]);
    return result.affectedRows;
  }
}

export default StokOpnameModel;
