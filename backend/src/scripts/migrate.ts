import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA = path.resolve(__dirname, '../../sql/schema.sql');

async function migrate(): Promise<void> {
  const dbName = process.env.DB_NAME || 'toko_plastik_v2';
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await conn.query(`USE \`${dbName}\``);
    await conn.query(fs.readFileSync(SCHEMA, 'utf-8'));
    console.log(`Tabel di database "${dbName}" siap.`);
  } finally {
    await conn.end();
  }
}

migrate().catch((err) => {
  console.error('Gagal membuat tabel:', err);
  process.exit(1);
});
