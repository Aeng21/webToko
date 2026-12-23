import db from '../config/database.js';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export type JenisKejadian = 'KULAKAN_TUNAI' | 'KULAKAN_UTANG' | 'BAYAR_UTANG' | 'BIAYA_TOKO' | 'PRIVE' | 'RETUR';

export interface Kejadian {
  id: number;
  tanggal: string;
  jenis: JenisKejadian;
  dari_kantong: string;
  ke_kantong: string;
  jumlah: number;
  supplier_id: number | null;
  supplier_nama?: string | null;
  jatuh_tempo: string | null;
  catatan: string | null;
  foto_nota: string | null;
  sumber: string;
  status: string;
  rincian?: { barang_id: number; barang_nama: string; subtotal: number }[];
}

export interface IsiKejadian {
  tanggal: string;
  jenis: JenisKejadian;
  dari_kantong: string;
  ke_kantong: string;
  jumlah: number;
  supplier_id: number | null;
  jatuh_tempo: string | null;
  catatan: string | null;
  foto_nota: string | null;
  rincian: { barang_id: number; subtotal: number }[];
}

const SELECT_DENGAN_SUPPLIER = `
  SELECT k.*, s.nama AS supplier_nama
  FROM kejadian k LEFT JOIN supplier s ON s.id = k.supplier_id`;

class KejadianModel {
  static async getByTanggal(tanggal: string): Promise<Kejadian[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      `${SELECT_DENGAN_SUPPLIER} WHERE k.tanggal = ? ORDER BY k.id ASC`,
      [tanggal]
    );
    const daftar = rows as Kejadian[];
    if (daftar.length === 0) return daftar;

    const [rincianRows] = await db.query<RowDataPacket[]>(
      `SELECT kd.kejadian_id, kd.barang_id, b.nama AS barang_nama, kd.subtotal
       FROM kulakan_detail kd JOIN barang b ON b.id = kd.barang_id
       WHERE kd.kejadian_id IN (?)`,
      [daftar.map((k) => k.id)]
    );
    for (const k of daftar) {
      k.rincian = rincianRows
        .filter((r) => r.kejadian_id === k.id)
        .map((r) => ({ barang_id: r.barang_id, barang_nama: r.barang_nama, subtotal: r.subtotal }));
    }
    return daftar;
  }

  static async getRange(dari: string, sampai: string): Promise<Kejadian[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      `${SELECT_DENGAN_SUPPLIER} WHERE k.tanggal BETWEEN ? AND ? ORDER BY k.tanggal ASC, k.id ASC`,
      [dari, sampai]
    );
    return rows as Kejadian[];
  }

  static async getSampai(sampai: string): Promise<Kejadian[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM kejadian WHERE tanggal <= ? ORDER BY tanggal ASC, id ASC',
      [sampai]
    );
    return rows as Kejadian[];
  }

  static async getUtangSemua(): Promise<Kejadian[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT * FROM kejadian WHERE status = 'TERKONFIRMASI' AND jenis IN ('KULAKAN_UTANG','BAYAR_UTANG')
       ORDER BY tanggal ASC, id ASC`
    );
    return rows as Kejadian[];
  }

  static async getBySupplier(supplierId: number): Promise<Kejadian[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT * FROM kejadian WHERE supplier_id = ? AND jenis IN ('KULAKAN_UTANG','BAYAR_UTANG')
       ORDER BY tanggal DESC, id DESC`,
      [supplierId]
    );
    return rows as Kejadian[];
  }

  // Total nilai kulakan per barang (dari rincian kulakan), untuk bobot margin
  static async getKulakanPerBarang(dari: string, sampai: string): Promise<{ barang_id: number; nilai_kulakan: number }[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT kd.barang_id, SUM(kd.subtotal) AS nilai_kulakan
       FROM kulakan_detail kd JOIN kejadian k ON k.id = kd.kejadian_id
       WHERE k.status = 'TERKONFIRMASI' AND k.tanggal BETWEEN ? AND ?
       GROUP BY kd.barang_id`,
      [dari, sampai]
    );
    return rows.map((r) => ({ barang_id: Number(r.barang_id), nilai_kulakan: Number(r.nilai_kulakan) }));
  }

  static async create(data: IsiKejadian): Promise<number> {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [result] = await conn.query<ResultSetHeader>(
        `INSERT INTO kejadian (tanggal, jenis, dari_kantong, ke_kantong, jumlah, supplier_id, jatuh_tempo, catatan, foto_nota)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [data.tanggal, data.jenis, data.dari_kantong, data.ke_kantong, data.jumlah,
          data.supplier_id, data.jatuh_tempo, data.catatan, data.foto_nota]
      );
      if (data.rincian.length > 0) {
        await conn.query('INSERT INTO kulakan_detail (kejadian_id, barang_id, subtotal) VALUES ?', [
          data.rincian.map((r) => [result.insertId, r.barang_id, r.subtotal]),
        ]);
      }
      await conn.commit();
      return result.insertId;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  static async getById(id: number): Promise<Kejadian | undefined> {
    const [rows] = await db.query<RowDataPacket[]>('SELECT * FROM kejadian WHERE id = ?', [id]);
    return rows[0] as Kejadian | undefined;
  }

  static async delete(id: number): Promise<number> {
    const [result] = await db.query<ResultSetHeader>('DELETE FROM kejadian WHERE id = ?', [id]);
    return result.affectedRows;
  }
}

export default KejadianModel;
