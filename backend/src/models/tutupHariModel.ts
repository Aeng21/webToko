import { RowDataPacket, ResultSetHeader } from 'mysql2';
import db from '../config/database.js';
import PengaturanModel from './pengaturanModel.js';

export interface TutupHari {
  id: number;
  tanggal: string;
  uang_dibawa_pagi: number;
  setoran_malam: number;
  receh_ditinggal: number;
  status: 'TERBUKA' | 'DITUTUP';
  is_data_lama: boolean;
  catatan: string | null;
  dibuat_oleh: number;
  dibuat_pada: string;
  diperbarui_pada: string;
}

function mapRow(row: RowDataPacket): TutupHari {
  return {
    id: Number(row.id),
    tanggal: String(row.tanggal),
    uang_dibawa_pagi: Number(row.uang_dibawa_pagi),
    setoran_malam: Number(row.setoran_malam),
    receh_ditinggal: Number(row.receh_ditinggal),
    status: row.status as 'TERBUKA' | 'DITUTUP',
    is_data_lama: Boolean(row.is_data_lama),
    catatan: row.catatan ? String(row.catatan) : null,
    dibuat_oleh: Number(row.dibuat_oleh),
    dibuat_pada: String(row.dibuat_pada),
    diperbarui_pada: String(row.diperbarui_pada),
  };
}

class TutupHariModel {
  static async findByTanggal(tanggal: string): Promise<TutupHari | undefined> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM tutup_hari WHERE tanggal = ? LIMIT 1',
      [tanggal]
    );
    return rows.length > 0 ? mapRow(rows[0]) : undefined;
  }

  static async findRange(dari: string, sampai: string, includeDataLama = false): Promise<TutupHari[]> {
    const extra = includeDataLama ? '' : 'AND is_data_lama = 0';
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT * FROM tutup_hari
       WHERE tanggal >= ? AND tanggal <= ? ${extra}
       ORDER BY tanggal ASC`,
      [dari, sampai]
    );
    return rows.map(mapRow);
  }

  /**
   * Ambil receh_ditinggal dari hari Tutup Hari terakhir sebelum tanggal ini (non-data-lama).
   * Jika belum ada hari sebelumnya, pakai receh_awal_laci dari Pengaturan.
   */
  static async getRecehSebelumnya(tanggal: string): Promise<number> {
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT receh_ditinggal FROM tutup_hari
       WHERE tanggal < ? AND is_data_lama = 0
       ORDER BY tanggal DESC
       LIMIT 1`,
      [tanggal]
    );
    if (rows.length > 0) {
      return Number(rows[0].receh_ditinggal);
    }
    const pengaturan = await PengaturanModel.get();
    return pengaturan.receh_awal_laci;
  }

  /**
   * Ambil daftar tanggal dalam N hari terakhir yang belum ditutup (terbuka atau belum ada record,
   * tapi memiliki kejadian atau berada dalam rentang sejak Tutup Hari pertama).
   */
  static async findHariBelumDitutup(sampaiTanggal: string, limitHari = 14): Promise<string[]> {
    const [firstRows] = await db.query<RowDataPacket[]>(
      `SELECT MIN(tanggal) AS mulai FROM (
        SELECT tanggal FROM tutup_hari WHERE is_data_lama = 0
        UNION ALL
        SELECT tanggal FROM kejadian WHERE status = 'TERKONFIRMASI'
      ) t`
    );
    const mulaiPertama = firstRows[0]?.mulai ? String(firstRows[0].mulai) : null;
    if (!mulaiPertama) return [];

    // Ambil semua tanggal yang sudah DITUTUP atau ditandai data lama
    const [closedRows] = await db.query<RowDataPacket[]>(
      `SELECT tanggal FROM tutup_hari
       WHERE (status = 'DITUTUP' OR is_data_lama = 1) AND tanggal <= ?`,
      [sampaiTanggal]
    );
    const closedSet = new Set(closedRows.map((r) => String(r.tanggal)));

    const belum: string[] = [];
    const [y, m, d] = sampaiTanggal.split('-').map(Number);
    const cursor = new Date(Date.UTC(y, m - 1, d));

    for (let i = 0; i < limitHari; i++) {
      const yy = cursor.getUTCFullYear();
      const mm = String(cursor.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(cursor.getUTCDate()).padStart(2, '0');
      const tgl = `${yy}-${mm}-${dd}`;
      if (tgl < mulaiPertama) break;
      if (!closedSet.has(tgl)) {
        belum.push(tgl);
      }
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    return belum;
  }

  /**
   * Simpan atau perbarui Tutup Hari, dan sinkronkan mutasi BAWA_PAGI & SETORAN_MALAM
   * secara atomik di tabel `kejadian` agar saldo LACI & KAS_IBU konsisten tanpa double-count.
   */
  static async saveAndSync(input: {
    tanggal: string;
    uang_dibawa_pagi: number;
    setoran_malam: number;
    receh_ditinggal: number;
    status: 'TERBUKA' | 'DITUTUP';
    catatan?: string | null;
    dibuat_oleh: number;
  }): Promise<TutupHari> {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const [existingRows] = await conn.query<RowDataPacket[]>(
        'SELECT id FROM tutup_hari WHERE tanggal = ? LIMIT 1',
        [input.tanggal]
      );

      let tutupHariId: number;
      if (existingRows.length > 0) {
        tutupHariId = Number(existingRows[0].id);
        await conn.query(
          `UPDATE tutup_hari SET
            uang_dibawa_pagi = ?,
            setoran_malam = ?,
            receh_ditinggal = ?,
            status = ?,
            is_data_lama = 0,
            catatan = ?
           WHERE id = ?`,
          [
            input.uang_dibawa_pagi,
            input.setoran_malam,
            input.receh_ditinggal,
            input.status,
            input.catatan ?? null,
            tutupHariId,
          ]
        );
      } else {
        const [result] = await conn.query<ResultSetHeader>(
          `INSERT INTO tutup_hari (
            tanggal, uang_dibawa_pagi, setoran_malam, receh_ditinggal,
            status, is_data_lama, catatan, dibuat_oleh
          ) VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
          [
            input.tanggal,
            input.uang_dibawa_pagi,
            input.setoran_malam,
            input.receh_ditinggal,
            input.status,
            input.catatan ?? null,
            input.dibuat_oleh,
          ]
        );
        tutupHariId = result.insertId;
      }

      // Sinkronkan mutasi otomatis BAWA_PAGI dan SETORAN_MALAM milik Tutup Hari ini
      await conn.query(
        `DELETE FROM kejadian
         WHERE tutup_hari_id = ? AND jenis IN ('BAWA_PAGI', 'SETORAN_MALAM')`,
        [tutupHariId]
      );

      if (input.uang_dibawa_pagi > 0) {
        await conn.query(
          `INSERT INTO kejadian (
            tanggal, jenis, jumlah, dari_kantong, ke_kantong,
            tutup_hari_id, catatan, sumber, status, dibuat_oleh
          ) VALUES (?, 'BAWA_PAGI', ?, 'KAS_IBU', 'LACI', ?, 'Otomatis dari Tutup Hari', 'FORM', 'TERKONFIRMASI', ?)`,
          [input.tanggal, input.uang_dibawa_pagi, tutupHariId, input.dibuat_oleh]
        );
      }

      if (input.setoran_malam > 0) {
        await conn.query(
          `INSERT INTO kejadian (
            tanggal, jenis, jumlah, dari_kantong, ke_kantong,
            tutup_hari_id, catatan, sumber, status, dibuat_oleh
          ) VALUES (?, 'SETORAN_MALAM', ?, 'LACI', 'KAS_IBU', ?, 'Otomatis dari Tutup Hari', 'FORM', 'TERKONFIRMASI', ?)`,
          [input.tanggal, input.setoran_malam, tutupHariId, input.dibuat_oleh]
        );
      }

      await conn.commit();

      const saved = await this.findByTanggal(input.tanggal);
      if (!saved) throw new Error('Gagal memuat kembali data Tutup Hari.');
      return saved;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  /**
   * Simpan banyak baris Data Lama (hanya tanggal + setoran_malam dari buku lama ibu).
   * Tidak membuat mutasi penjualan pasti dan ditandai is_data_lama = 1.
   */
  static async saveDataLamaBatch(
    rows: Array<{ tanggal: string; setoran_malam: number; catatan?: string | null }>,
    dibuatOleh: number
  ): Promise<{ tersimpan: number; dilewati: string[] }> {
    const conn = await db.getConnection();
    let tersimpan = 0;
    const dilewati: string[] = [];
    try {
      await conn.beginTransaction();
      for (const row of rows) {
        const [existing] = await conn.query<RowDataPacket[]>(
          'SELECT id, is_data_lama FROM tutup_hari WHERE tanggal = ? LIMIT 1',
          [row.tanggal]
        );
        if (existing.length > 0) {
          if (Boolean(existing[0].is_data_lama)) {
            await conn.query(
              `UPDATE tutup_hari SET setoran_malam = ?, catatan = ? WHERE id = ?`,
              [row.setoran_malam, row.catatan ?? 'Data lama, tanpa rincian pengeluaran', existing[0].id]
            );
            tersimpan++;
          } else {
            // Jangan timpa Tutup Hari reguler yang sudah tercatat lengkap
            dilewati.push(row.tanggal);
          }
        } else {
          await conn.query(
            `INSERT INTO tutup_hari (
              tanggal, uang_dibawa_pagi, setoran_malam, receh_ditinggal,
              status, is_data_lama, catatan, dibuat_oleh
            ) VALUES (?, 0, ?, 0, 'DITUTUP', 1, ?, ?)`,
            [
              row.tanggal,
              row.setoran_malam,
              row.catatan ?? 'Data lama, tanpa rincian pengeluaran',
              dibuatOleh,
            ]
          );
          tersimpan++;
        }
      }
      await conn.commit();
      return { tersimpan, dilewati };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  static async findAllDataLama(): Promise<TutupHari[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT * FROM tutup_hari WHERE is_data_lama = 1 ORDER BY tanggal DESC`
    );
    return rows.map(mapRow);
  }

  static async deleteDataLama(id: number): Promise<boolean> {
    const [result] = await db.query<ResultSetHeader>(
      'DELETE FROM tutup_hari WHERE id = ? AND is_data_lama = 1',
      [id]
    );
    return result.affectedRows > 0;
  }
}

export default TutupHariModel;
