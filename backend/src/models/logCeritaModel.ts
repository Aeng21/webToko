import { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/database.js';

export interface LogCeritaAi {
  id: number;
  tanggal: string;
  teks_asli: string;
  file_audio: string | null;
  hasil_ai_json: unknown;
  hasil_koreksi_json: unknown;
  dibuat_oleh: number;
  dibuat_pada: string;
}

class LogCeritaModel {
  static async create(input: {
    tanggal: string;
    teks_asli: string;
    file_audio?: string | null;
    hasil_ai_json?: unknown;
    hasil_koreksi_json?: unknown;
    dibuat_oleh: number;
  }): Promise<number> {
    const [result] = await db.query<ResultSetHeader>(
      `INSERT INTO log_cerita_ai (tanggal, teks_asli, file_audio, hasil_ai_json, hasil_koreksi_json, dibuat_oleh)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        input.tanggal,
        input.teks_asli,
        input.file_audio ?? null,
        input.hasil_ai_json ? JSON.stringify(input.hasil_ai_json) : null,
        input.hasil_koreksi_json ? JSON.stringify(input.hasil_koreksi_json) : null,
        input.dibuat_oleh,
      ]
    );
    return result.insertId;
  }

  static async findRecent(limit = 50): Promise<LogCeritaAi[]> {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM log_cerita_ai ORDER BY tanggal DESC, id DESC LIMIT ?',
      [limit]
    );
    return rows as unknown as LogCeritaAi[];
  }
}

export default LogCeritaModel;
