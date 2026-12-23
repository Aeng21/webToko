import db from '../config/database.js';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface Barang {
  id: number;
  nama: string;
  kategori: string;
  satuan: string;
  harga_modal: number;
  harga_jual: number;
}

export interface RiwayatHarga {
  harga_modal: number;
  harga_jual: number;
  dicatat_pada: string;
}

class BarangModel {
  static async getAll(): Promise<Barang[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT id, nama, kategori, satuan, harga_modal, harga_jual FROM barang ORDER BY kategori ASC, nama ASC'
    );
    return rows as Barang[];
  }

  static async getById(id: number): Promise<Barang | undefined> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT id, nama, kategori, satuan, harga_modal, harga_jual FROM barang WHERE id = ?',
      [id]
    );
    return rows[0] as Barang | undefined;
  }

  static async create(data: Omit<Barang, 'id'>): Promise<number> {
    const [result] = await db.query<ResultSetHeader>(
      'INSERT INTO barang (nama, kategori, satuan, harga_modal, harga_jual) VALUES (?, ?, ?, ?, ?)',
      [data.nama, data.kategori, data.satuan, data.harga_modal, data.harga_jual]
    );
    await BarangModel.catatRiwayat(result.insertId, data.harga_modal, data.harga_jual);
    return result.insertId;
  }

  // Riwayat harga tersimpan otomatis kalau harga modal / jual berubah
  static async update(id: number, data: Omit<Barang, 'id'>): Promise<number> {
    const lama = await BarangModel.getById(id);
    if (!lama) return 0;
    const [result] = await db.query<ResultSetHeader>(
      'UPDATE barang SET nama = ?, kategori = ?, satuan = ?, harga_modal = ?, harga_jual = ? WHERE id = ?',
      [data.nama, data.kategori, data.satuan, data.harga_modal, data.harga_jual, id]
    );
    if (lama.harga_modal !== data.harga_modal || lama.harga_jual !== data.harga_jual) {
      await BarangModel.catatRiwayat(id, data.harga_modal, data.harga_jual);
    }
    return result.affectedRows;
  }

  static async delete(id: number): Promise<number> {
    const [result] = await db.query<ResultSetHeader>('DELETE FROM barang WHERE id = ?', [id]);
    return result.affectedRows;
  }

  static async getRiwayat(id: number): Promise<RiwayatHarga[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT harga_modal, harga_jual, dicatat_pada FROM riwayat_harga WHERE barang_id = ? ORDER BY dicatat_pada DESC, id DESC',
      [id]
    );
    return rows as RiwayatHarga[];
  }

  private static async catatRiwayat(id: number, modal: number, jual: number): Promise<void> {
    await db.query('INSERT INTO riwayat_harga (barang_id, harga_modal, harga_jual) VALUES (?, ?, ?)', [id, modal, jual]);
  }
}

export default BarangModel;
