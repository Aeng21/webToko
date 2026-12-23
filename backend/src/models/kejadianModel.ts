import { RowDataPacket, ResultSetHeader } from 'mysql2';
import db from '../config/database.js';
import {
  JenisKejadian,
  Kantong,
  StatusKejadian,
  SumberKejadian,
} from '../config/constants.js';

export interface KulakanDetailItem {
  id?: number;
  kejadian_id?: number;
  barang_id: number;
  barang_nama?: string;
  barang_satuan?: string;
  jumlah: number;
  harga_satuan: number;
  subtotal: number;
}

export interface Kejadian {
  id: number;
  tanggal: string;
  jenis: JenisKejadian;
  jumlah: number;
  dari_kantong: Kantong | null;
  ke_kantong: Kantong | null;
  supplier_id: number | null;
  supplier_nama?: string | null;
  pembeli_id: number | null;
  pembeli_nama?: string | null;
  tutup_hari_id: number | null;
  kategori: string | null;
  catatan: string | null;
  jatuh_tempo: string | null;
  foto_nota: string | null;
  referensi_eksternal: string | null;
  sumber: SumberKejadian;
  status: StatusKejadian;
  log_cerita_id: number | null;
  dibuat_oleh: number;
  dibuat_oleh_nama?: string;
  dibuat_pada: string;
  diperbarui_pada: string;
  rincian_barang?: KulakanDetailItem[];
}

export interface CreateKejadianInput {
  tanggal: string;
  jenis: JenisKejadian;
  jumlah: number;
  dari_kantong: Kantong | null;
  ke_kantong: Kantong | null;
  supplier_id?: number | null;
  pembeli_id?: number | null;
  tutup_hari_id?: number | null;
  kategori?: string | null;
  catatan?: string | null;
  jatuh_tempo?: string | null;
  foto_nota?: string | null;
  referensi_eksternal?: string | null;
  sumber?: SumberKejadian;
  status?: StatusKejadian;
  log_cerita_id?: number | null;
  dibuat_oleh: number;
  rincian_barang?: Array<{
    barang_id: number;
    jumlah: number;
    harga_satuan: number;
  }>;
}

export interface FilterKejadian {
  tanggal?: string;
  dari?: string;
  sampai?: string;
  jenis?: JenisKejadian;
  dari_kantong?: Kantong;
  supplier_id?: number;
  pembeli_id?: number;
  status?: StatusKejadian;
  sertakan_otomatis?: boolean;
}

function mapRow(row: RowDataPacket): Kejadian {
  return {
    id: Number(row.id),
    tanggal: String(row.tanggal),
    jenis: row.jenis as JenisKejadian,
    jumlah: Number(row.jumlah),
    dari_kantong: (row.dari_kantong as Kantong) || null,
    ke_kantong: (row.ke_kantong as Kantong) || null,
    supplier_id: row.supplier_id ? Number(row.supplier_id) : null,
    supplier_nama: row.supplier_nama ? String(row.supplier_nama) : null,
    pembeli_id: row.pembeli_id ? Number(row.pembeli_id) : null,
    pembeli_nama: row.pembeli_nama ? String(row.pembeli_nama) : null,
    tutup_hari_id: row.tutup_hari_id ? Number(row.tutup_hari_id) : null,
    kategori: row.kategori ? String(row.kategori) : null,
    catatan: row.catatan ? String(row.catatan) : null,
    jatuh_tempo: row.jatuh_tempo ? String(row.jatuh_tempo) : null,
    foto_nota: row.foto_nota ? String(row.foto_nota) : null,
    referensi_eksternal: row.referensi_eksternal ? String(row.referensi_eksternal) : null,
    sumber: row.sumber as SumberKejadian,
    status: row.status as StatusKejadian,
    log_cerita_id: row.log_cerita_id ? Number(row.log_cerita_id) : null,
    dibuat_oleh: Number(row.dibuat_oleh),
    dibuat_oleh_nama: row.dibuat_oleh_nama ? String(row.dibuat_oleh_nama) : undefined,
    dibuat_pada: String(row.dibuat_pada),
    diperbarui_pada: String(row.diperbarui_pada),
  };
}

class KejadianModel {
  static async findAll(filter: FilterKejadian = {}): Promise<Kejadian[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.tanggal) {
      conditions.push('k.tanggal = ?');
      params.push(filter.tanggal);
    }
    if (filter.dari) {
      conditions.push('k.tanggal >= ?');
      params.push(filter.dari);
    }
    if (filter.sampai) {
      conditions.push('k.tanggal <= ?');
      params.push(filter.sampai);
    }
    if (filter.jenis) {
      conditions.push('k.jenis = ?');
      params.push(filter.jenis);
    }
    if (filter.dari_kantong) {
      conditions.push('k.dari_kantong = ?');
      params.push(filter.dari_kantong);
    }
    if (filter.supplier_id) {
      conditions.push('k.supplier_id = ?');
      params.push(filter.supplier_id);
    }
    if (filter.pembeli_id) {
      conditions.push('k.pembeli_id = ?');
      params.push(filter.pembeli_id);
    }
    if (filter.status) {
      conditions.push('k.status = ?');
      params.push(filter.status);
    }
    if (filter.sertakan_otomatis === false) {
      conditions.push('k.tutup_hari_id IS NULL');
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT k.*,
             s.nama AS supplier_nama,
             p.nama AS pembeli_nama,
             u.nama_lengkap AS dibuat_oleh_nama
      FROM kejadian k
      LEFT JOIN supplier s ON s.id = k.supplier_id
      LEFT JOIN pembeli p ON p.id = k.pembeli_id
      LEFT JOIN pengguna u ON u.id = k.dibuat_oleh
      ${where}
      ORDER BY k.tanggal DESC, k.id DESC
    `;
    const [rows] = await db.query<RowDataPacket[]>(sql, params);
    const items = rows.map(mapRow);

    if (items.length > 0) {
      const ids = items.map((i) => i.id);
      const [detailRows] = await db.query<RowDataPacket[]>(
        `SELECT kd.*, b.nama AS barang_nama, b.satuan AS barang_satuan
         FROM kulakan_detail kd
         JOIN barang b ON b.id = kd.barang_id
         WHERE kd.kejadian_id IN (?)`,
        [ids]
      );
      const detailMap = new Map<number, KulakanDetailItem[]>();
      for (const r of detailRows) {
        const kid = Number(r.kejadian_id);
        const list = detailMap.get(kid) || [];
        list.push({
          id: Number(r.id),
          kejadian_id: kid,
          barang_id: Number(r.barang_id),
          barang_nama: String(r.barang_nama),
          barang_satuan: String(r.barang_satuan),
          jumlah: Number(r.jumlah),
          harga_satuan: Number(r.harga_satuan),
          subtotal: Number(r.subtotal),
        });
        detailMap.set(kid, list);
      }
      for (const item of items) {
        item.rincian_barang = detailMap.get(item.id) || [];
      }
    }

    return items;
  }

  static async findById(id: number): Promise<Kejadian | undefined> {
    const [rows] = await db.query<RowDataPacket[]>(
      `SELECT k.*,
              s.nama AS supplier_nama,
              p.nama AS pembeli_nama,
              u.nama_lengkap AS dibuat_oleh_nama
       FROM kejadian k
       LEFT JOIN supplier s ON s.id = k.supplier_id
       LEFT JOIN pembeli p ON p.id = k.pembeli_id
       LEFT JOIN pengguna u ON u.id = k.dibuat_oleh
       WHERE k.id = ?
       LIMIT 1`,
      [id]
    );
    if (rows.length === 0) return undefined;
    const item = mapRow(rows[0]);

    const [detailRows] = await db.query<RowDataPacket[]>(
      `SELECT kd.*, b.nama AS barang_nama, b.satuan AS barang_satuan
       FROM kulakan_detail kd
       JOIN barang b ON b.id = kd.barang_id
       WHERE kd.kejadian_id = ?`,
      [id]
    );
    item.rincian_barang = detailRows.map((r) => ({
      id: Number(r.id),
      kejadian_id: Number(r.kejadian_id),
      barang_id: Number(r.barang_id),
      barang_nama: String(r.barang_nama),
      barang_satuan: String(r.barang_satuan),
      jumlah: Number(r.jumlah),
      harga_satuan: Number(r.harga_satuan),
      subtotal: Number(r.subtotal),
    }));

    return item;
  }

  static async create(input: CreateKejadianInput): Promise<number> {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const [result] = await conn.query<ResultSetHeader>(
        `INSERT INTO kejadian (
          tanggal, jenis, jumlah, dari_kantong, ke_kantong,
          supplier_id, pembeli_id, tutup_hari_id, kategori, catatan,
          jatuh_tempo, foto_nota, referensi_eksternal, sumber, status,
          log_cerita_id, dibuat_oleh
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.tanggal,
          input.jenis,
          input.jumlah,
          input.dari_kantong,
          input.ke_kantong,
          input.supplier_id ?? null,
          input.pembeli_id ?? null,
          input.tutup_hari_id ?? null,
          input.kategori ?? null,
          input.catatan ?? null,
          input.jatuh_tempo ?? null,
          input.foto_nota ?? null,
          input.referensi_eksternal ?? null,
          input.sumber ?? 'FORM',
          input.status ?? 'TERKONFIRMASI',
          input.log_cerita_id ?? null,
          input.dibuat_oleh,
        ]
      );
      const kejadianId = result.insertId;

      if (input.rincian_barang && input.rincian_barang.length > 0) {
        for (const item of input.rincian_barang) {
          const subtotal = Math.round(item.jumlah * item.harga_satuan);
          await conn.query(
            `INSERT INTO kulakan_detail (kejadian_id, barang_id, jumlah, harga_satuan, subtotal)
             VALUES (?, ?, ?, ?, ?)`,
            [kejadianId, item.barang_id, item.jumlah, item.harga_satuan, subtotal]
          );
        }
      }

      await conn.commit();
      return kejadianId;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  static async update(
    id: number,
    input: Partial<Omit<CreateKejadianInput, 'dibuat_oleh'>>
  ): Promise<boolean> {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const existing = await this.findById(id);
      if (!existing) {
        await conn.rollback();
        return false;
      }

      await conn.query(
        `UPDATE kejadian SET
          tanggal = ?,
          jenis = ?,
          jumlah = ?,
          dari_kantong = ?,
          ke_kantong = ?,
          supplier_id = ?,
          pembeli_id = ?,
          kategori = ?,
          catatan = ?,
          jatuh_tempo = ?,
          foto_nota = ?,
          status = ?
         WHERE id = ?`,
        [
          input.tanggal ?? existing.tanggal,
          input.jenis ?? existing.jenis,
          input.jumlah ?? existing.jumlah,
          input.dari_kantong !== undefined ? input.dari_kantong : existing.dari_kantong,
          input.ke_kantong !== undefined ? input.ke_kantong : existing.ke_kantong,
          input.supplier_id !== undefined ? input.supplier_id : existing.supplier_id,
          input.pembeli_id !== undefined ? input.pembeli_id : existing.pembeli_id,
          input.kategori !== undefined ? input.kategori : existing.kategori,
          input.catatan !== undefined ? input.catatan : existing.catatan,
          input.jatuh_tempo !== undefined ? input.jatuh_tempo : existing.jatuh_tempo,
          input.foto_nota !== undefined ? input.foto_nota : existing.foto_nota,
          input.status ?? existing.status,
          id,
        ]
      );

      if (input.rincian_barang !== undefined) {
        await conn.query('DELETE FROM kulakan_detail WHERE kejadian_id = ?', [id]);
        for (const item of input.rincian_barang) {
          const subtotal = Math.round(item.jumlah * item.harga_satuan);
          await conn.query(
            `INSERT INTO kulakan_detail (kejadian_id, barang_id, jumlah, harga_satuan, subtotal)
             VALUES (?, ?, ?, ?, ?)`,
            [id, item.barang_id, item.jumlah, item.harga_satuan, subtotal]
          );
        }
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

  static async delete(id: number): Promise<boolean> {
    const [result] = await db.query<ResultSetHeader>(
      'DELETE FROM kejadian WHERE id = ? AND tutup_hari_id IS NULL',
      [id]
    );
    return result.affectedRows > 0;
  }

  static async existsByReferensi(referensi: string): Promise<boolean> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT id FROM kejadian WHERE referensi_eksternal = ? LIMIT 1',
      [referensi]
    );
    return rows.length > 0;
  }
}

export default KejadianModel;
