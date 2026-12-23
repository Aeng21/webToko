import db from '../config/database.js';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface TutupHari {
  id: number;
  tanggal: string;
  uang_dibawa_pagi: number;
  setoran_malam: number;
  receh_ditinggal: number;
  qris: number;
  data_lama: number;
  catatan: string | null;
}

export type IsiTutupHari = Pick<TutupHari, 'uang_dibawa_pagi' | 'setoran_malam' | 'receh_ditinggal' | 'qris'>;

class TutupHariModel {
  static async getByTanggal(tanggal: string): Promise<TutupHari | undefined> {
    const [rows] = await db.query<RowDataPacket[]>('SELECT * FROM tutup_hari WHERE tanggal = ?', [tanggal]);
    return rows[0] as TutupHari | undefined;
  }

  // Semua hari biasa (bukan data lama) sampai tanggal tertentu, urut naik
  static async getHariBiasaSampai(sampai: string): Promise<TutupHari[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM tutup_hari WHERE data_lama = 0 AND tanggal <= ? ORDER BY tanggal ASC',
      [sampai]
    );
    return rows as TutupHari[];
  }

  // Receh ditinggal pada hari biasa terakhir SEBELUM tanggal ini
  static async getRecehSebelum(tanggal: string): Promise<number | null> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT receh_ditinggal FROM tutup_hari WHERE data_lama = 0 AND tanggal < ? ORDER BY tanggal DESC LIMIT 1',
      [tanggal]
    );
    return rows.length ? Number(rows[0].receh_ditinggal) : null;
  }

  static async simpan(tanggal: string, data: IsiTutupHari): Promise<void> {
    await db.query(
      `INSERT INTO tutup_hari (tanggal, uang_dibawa_pagi, setoran_malam, receh_ditinggal, qris, data_lama)
       VALUES (?, ?, ?, ?, ?, 0)
       ON DUPLICATE KEY UPDATE uang_dibawa_pagi = VALUES(uang_dibawa_pagi), setoran_malam = VALUES(setoran_malam),
         receh_ditinggal = VALUES(receh_ditinggal), qris = VALUES(qris), data_lama = 0`,
      [tanggal, data.uang_dibawa_pagi, data.setoran_malam, data.receh_ditinggal, data.qris]
    );
  }

  static async getTanggalTertutup(dari: string, sampai: string): Promise<Set<string>> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT tanggal FROM tutup_hari WHERE tanggal BETWEEN ? AND ?',
      [dari, sampai]
    );
    return new Set(rows.map((r) => String(r.tanggal)));
  }

  // ---------- Data lama (catatan buku Ibu, hanya setoran malam) ----------
  static async getDataLama(): Promise<TutupHari[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM tutup_hari WHERE data_lama = 1 ORDER BY tanggal DESC'
    );
    return rows as TutupHari[];
  }

  static async getDataLamaRange(dari: string, sampai: string): Promise<TutupHari[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM tutup_hari WHERE data_lama = 1 AND tanggal BETWEEN ? AND ? ORDER BY tanggal ASC',
      [dari, sampai]
    );
    return rows as TutupHari[];
  }

  static async cariTanggalAda(daftarTanggal: string[]): Promise<string[]> {
    if (daftarTanggal.length === 0) return [];
    const [rows] = await db.query<RowDataPacket[]>('SELECT tanggal FROM tutup_hari WHERE tanggal IN (?)', [daftarTanggal]);
    return rows.map((r) => String(r.tanggal));
  }

  static async createDataLama(baris: { tanggal: string; setoran_malam: number; catatan: string | null }[]): Promise<number> {
    if (baris.length === 0) return 0;
    const [result] = await db.query<ResultSetHeader>(
      'INSERT INTO tutup_hari (tanggal, setoran_malam, catatan, data_lama) VALUES ?',
      [baris.map((b) => [b.tanggal, b.setoran_malam, b.catatan, 1])]
    );
    return result.affectedRows;
  }

  static async deleteDataLama(id: number): Promise<number> {
    const [result] = await db.query<ResultSetHeader>('DELETE FROM tutup_hari WHERE id = ? AND data_lama = 1', [id]);
    return result.affectedRows;
  }
}

export default TutupHariModel;
