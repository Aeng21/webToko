import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MIGRATIONS_DIR = path.resolve(__dirname, '../../sql/migrations');

async function migrate(): Promise<void> {
  const dbName = process.env.DB_NAME || 'toko_plastik';
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    timezone: '+07:00',
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.query(`USE \`${dbName}\``);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        filename VARCHAR(255) NOT NULL UNIQUE,
        executed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB
    `);

    const [executedRows] = await connection.query<mysql.RowDataPacket[]>(
      'SELECT filename FROM _migrations'
    );
    const executed = new Set(executedRows.map((r) => String(r.filename)));

    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      if (executed.has(file)) {
        console.log(`[SKIP] ${file} sudah dijalankan.`);
        continue;
      }

      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf-8');
      console.log(`[RUN] Menjalankan migrasi ${file}...`);
      await connection.query(sql);
      await connection.query('INSERT INTO _migrations (filename) VALUES (?)', [file]);
      console.log(`[OK] ${file} selesai.`);
    }

    console.log('Semua migrasi database selesai.');
  } finally {
    await connection.end();
  }
}

migrate().catch((err) => {
  console.error('Gagal menjalankan migrasi:', err);
  process.exit(1);
});
