import { RowDataPacket, ResultSetHeader } from 'mysql2';
import db from '../config/database.js';

export interface Barang {
  id: number;
  nama: string;
  kategori: string;
  satuan: string;
  harga_modal: number;
  harga_jual: number;
  margin_persen: number;
  aktif: boolean;
  dibuat_pada: string;
  diperbarui_pada: string;
}

export interface RiwayatHargaBarang {
  id: number;
  barang_id: number;
  harga_modal_lama: number;
  harga_modal_baru: number;
  harga_jual_lama: number;
  harga_jual_baru: number;
  diubah_oleh: number;
  diubah_oleh_nama?: string;
  diubah_pada: string;
}

function mapBarangRow(row: RowDataPacket): Barang {
  const modal = Number(row.harga_modal);
  const jual = Number(row.harga_jual);
  const margin = jual > 0 ? ((jual - modal) / jual) * 100 : 0;
  return {
    id: Number(row.id),
    nama: String(row.nama),
    kategori: String(row.kategori),
    satuan: String(row.satuan),
    harga_modal: modal,
    harga_jual: jual,
    margin_persen: Math.round(margin * 100) / 100,
    aktif: Boolean(row.aktif),
    dibuat_pada: String(row.dibuat_pada),
    diperbarui_pada: String(row.diperbarui_pada),
  };
}

class BarangModel {
  static async findAll(filter: { cari?: string; kategori?: string; hanyaAktif?: boolean } = {}): Promise<Barang[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.hanyaAktif !== false) {
      conditions.push('aktif = 1');
    }
    if (filter.kategori) {
      conditions.push('kategori = ?');
      params.push(filter.kategori);
    }
    if (filter.cari) {
      conditions.push('(nama LIKE ? OR kategori LIKE ?)');
      const pattern = `%${filter.cari}%`;
      params.push(pattern, pattern);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT * FROM barang ${where} ORDER BY kategori ASC, nama ASC`,
      params
    );
    return rows.map(mapBarangRow);
  }

  static async getKategoriList(): Promise<string[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT DISTINCT kategori FROM barang WHERE aktif = 1 ORDER BY kategori ASC`
    );
    return rows.map((r) => String(r.kategori));
  }

  static async findByIdWithRiwayat(id: number): Promise<{ barang: Barang; riwayat: RiwayatHargaBarang[] } | undefined> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM barang WHERE id = ? LIMIT 1',
      [id]
    );
    if (rows.length === 0) return undefined;
    const barang = mapBarangRow(rows[0]);

    const [riwayatRows] = await db.query<RowDataPacket[]>(
      `SELECT r.*, u.nama_lengkap AS diubah_oleh_nama
       FROM riwayat_harga_barang r
       LEFT JOIN pengguna u ON u.id = r.diubah_oleh
       WHERE r.barang_id = ?
       ORDER BY r.diubah_pada DESC, r.id DESC
       LIMIT 30`,
      [id]
    );

    const riwayat: RiwayatHargaBarang[] = riwayatRows.map((r) => ({
      id: Number(r.id),
      barang_id: Number(r.barang_id),
      harga_modal_lama: Number(r.harga_modal_lama),
      harga_modal_baru: Number(r.harga_modal_baru),
      harga_jual_lama: Number(r.harga_jual_lama),
      harga_jual_baru: Number(r.harga_jual_baru),
      diubah_oleh: Number(r.diubah_oleh),
      diubah_oleh_nama: r.diubah_oleh_nama ? String(r.diubah_oleh_nama) : undefined,
      diubah_pada: String(r.diubah_pada),
    }));

    return { barang, riwayat };
  }

  static async create(data: {
    nama: string;
    kategori: string;
    satuan: string;
    harga_modal: number;
    harga_jual: number;
  }): Promise<number> {
    const [result] = await db.query<ResultSetHeader>(
      `INSERT INTO barang (nama, kategori, satuan, harga_modal, harga_jual)
       VALUES (?, ?, ?, ?, ?)`,
      [data.nama, data.kategori, data.satuan, data.harga_modal, data.harga_jual]
    );
    return result.insertId;
  }

  /**
   * Perbarui data barang. Jika harga_modal atau harga_jual berubah,
   * otomatis catat ke tabel `riwayat_harga_barang`.
   */
  static async update(
    id: number,
    data: {
      nama: string;
      kategori: string;
      satuan: string;
      harga_modal: number;
      harga_jual: number;
    },
    diubahOleh: number
  ): Promise<boolean> {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const [existingRows] = await conn.query<RowDataPacket[]>(
        'SELECT * FROM barang WHERE id = ? LIMIT 1',
        [id]
      );
      if (existingRows.length === 0) {
        await conn.rollback();
        return false;
      }
      const lama = existingRows[0];
      const modalLama = Number(lama.harga_modal);
      const jualLama = Number(lama.harga_jual);

      await conn.query(
        `UPDATE barang SET nama = ?, kategori = ?, satuan = ?, harga_modal = ?, harga_jual = ?, aktif = 1 WHERE id = ?`,
        [data.nama, data.kategori, data.satuan, data.harga_modal, data.harga_jual, id]
      );

      if (modalLama !== data.harga_modal || jualLama !== data.harga_jual) {
        await conn.query(
          `INSERT INTO riwayat_harga_barang
            (barang_id, harga_modal_lama, harga_modal_baru, harga_jual_lama, harga_jual_baru, diubah_oleh)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [id, modalLama, data.harga_modal, jualLama, data.harga_jual, diubahOleh]
        );
      }

      await conn.commit();
      return true;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  static async softDelete(id: number): Promise<boolean> {
    const [result] = await db.query<ResultSetHeader>(
      'UPDATE barang SET aktif = 0 WHERE id = ?',
      [id]
    );
    return result.affectedRows > 0;
  }

  /**
   * Impor massal barang dari CSV (insert baru atau update harga jika nama sudah ada).
   */
  static async upsertBatch(
    items: Array<{
      nama: string;
      kategori: string;
      satuan: string;
      harga_modal: number;
      harga_jual: number;
    }>,
    diubahOleh: number
  ): Promise<{ ditambah: number; diperbarui: number }> {
    const conn = await db.getConnection();
    let ditambah = 0;
    let diperbarui = 0;
    try {
      await conn.beginTransaction();
      for (const item of items) {
        const [existingRows] = await conn.query<RowDataPacket[]>(
          'SELECT id, harga_modal, harga_jual FROM barang WHERE nama = ? LIMIT 1',
          [item.nama]
        );
        if (existingRows.length > 0) {
          const lama = existingRows[0];
          const id = Number(lama.id);
          const modalLama = Number(lama.harga_modal);
          const jualLama = Number(lama.harga_jual);

          await conn.query(
            `UPDATE barang SET kategori = ?, satuan = ?, harga_modal = ?, harga_jual = ?, aktif = 1 WHERE id = ?`,
            [item.kategori, item.satuan, item.harga_modal, item.harga_jual, id]
          );

          if (modalLama !== item.harga_modal || jualLama !== item.harga_jual) {
            await conn.query(
              `INSERT INTO riwayat_harga_barang
                (barang_id, harga_modal_lama, harga_modal_baru, harga_jual_lama, harga_jual_baru, diubah_oleh)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [id, modalLama, item.harga_modal, jualLama, item.harga_jual, diubahOleh]
            );
          }
          diperbarui++;
        } else {
          await conn.query(
            `INSERT INTO barang (nama, kategori, satuan, harga_modal, harga_jual) VALUES (?, ?, ?, ?, ?)`,
            [item.nama, item.kategori, item.satuan, item.harga_modal, item.harga_jual]
          );
          ditambah++;
        }
      }
      await conn.commit();
      return { ditambah, diperbarui };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }
}

export default BarangModel;
