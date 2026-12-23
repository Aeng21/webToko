import { RowDataPacket, ResultSetHeader } from 'mysql2';
import db from '../config/database.js';

export interface Pengguna {
  id: number;
  username: string;
  nama_lengkap: string;
  password_hash: string;
  peran: 'IBU' | 'ANAK';
  dibuat_pada: string;
}

class PenggunaModel {
  static async findByUsername(username: string): Promise<Pengguna | undefined> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM pengguna WHERE username = ? LIMIT 1',
      [username]
    );
    return rows[0] as Pengguna | undefined;
  }

  static async findById(id: number): Promise<Pengguna | undefined> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM pengguna WHERE id = ? LIMIT 1',
      [id]
    );
    return rows[0] as Pengguna | undefined;
  }

  static async upsert(data: {
    username: string;
    nama_lengkap: string;
    password_hash: string;
    peran: 'IBU' | 'ANAK';
  }): Promise<number> {
    const [result] = await db.query<ResultSetHeader>(
      `INSERT INTO pengguna (username, nama_lengkap, password_hash, peran)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         nama_lengkap = VALUES(nama_lengkap),
         peran = VALUES(peran)`,
      [data.username, data.nama_lengkap, data.password_hash, data.peran]
    );
    if (result.insertId) return result.insertId;
    const existing = await this.findByUsername(data.username);
    return existing ? existing.id : 0;
  }
}

export default PenggunaModel;
