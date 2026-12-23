import db from '../config/database.js';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface Supplier {
  id: number;
  nama: string;
  telepon: string | null;
  catatan: string | null;
  utang_awal: number;
}

class SupplierModel {
  static async getAll(): Promise<Supplier[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT id, nama, telepon, catatan, utang_awal FROM supplier ORDER BY nama ASC'
    );
    return rows as Supplier[];
  }

  static async getById(id: number): Promise<Supplier | undefined> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT id, nama, telepon, catatan, utang_awal FROM supplier WHERE id = ?',
      [id]
    );
    return rows[0] as Supplier | undefined;
  }

  static async create(data: Omit<Supplier, 'id'>): Promise<number> {
    const [result] = await db.query<ResultSetHeader>(
      'INSERT INTO supplier (nama, telepon, catatan, utang_awal) VALUES (?, ?, ?, ?)',
      [data.nama, data.telepon, data.catatan, data.utang_awal]
    );
    return result.insertId;
  }

  static async update(id: number, data: Omit<Supplier, 'id'>): Promise<number> {
    const [result] = await db.query<ResultSetHeader>(
      'UPDATE supplier SET nama = ?, telepon = ?, catatan = ?, utang_awal = ? WHERE id = ?',
      [data.nama, data.telepon, data.catatan, data.utang_awal, id]
    );
    return result.affectedRows;
  }

  static async delete(id: number): Promise<number> {
    const [result] = await db.query<ResultSetHeader>('DELETE FROM supplier WHERE id = ?', [id]);
    return result.affectedRows;
  }
}

export default SupplierModel;
