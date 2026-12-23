import db from '../config/database.js';
import { RowDataPacket } from 'mysql2';

export interface PengaturanAwal {
  receh_awal_laci: number;
  uang_awal_ibu: number;
  tanggal_mulai: string;
}

class PengaturanModel {
  static async get(): Promise<PengaturanAwal | null> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT receh_awal_laci, uang_awal_ibu, tanggal_mulai FROM pengaturan_awal WHERE id = 1'
    );
    return (rows[0] as PengaturanAwal | undefined) ?? null;
  }

  static async simpan(data: PengaturanAwal): Promise<void> {
    await db.query(
      `INSERT INTO pengaturan_awal (id, receh_awal_laci, uang_awal_ibu, tanggal_mulai) VALUES (1, ?, ?, ?)
       ON DUPLICATE KEY UPDATE receh_awal_laci = VALUES(receh_awal_laci),
         uang_awal_ibu = VALUES(uang_awal_ibu), tanggal_mulai = VALUES(tanggal_mulai)`,
      [data.receh_awal_laci, data.uang_awal_ibu, data.tanggal_mulai]
    );
  }
}

export default PengaturanModel;
