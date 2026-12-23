import { parse } from 'csv-parse/sync';
import { parseRupiah } from '../../utils/rupiah.js';
import { isValidDateStr } from '../../utils/dateWib.js';

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/)[0] || '';
  const semicolons = (firstLine.match(/;/g) || []).length;
  const commas = (firstLine.match(/,/g) || []).length;
  return semicolons > commas ? ';' : ',';
}

export interface CsvPreviewResult {
  headers: string[];
  rows: Record<string, string>[];
  total_baris: number;
}

/**
 * Baca file CSV menjadi header + array of record (auto-detect koma / titik koma).
 */
export function parseCsvGeneric(buffer: Buffer): CsvPreviewResult {
  const raw = buffer.toString('utf-8').replace(/^\uFEFF/, '').trim();
  if (!raw) {
    throw new Error('File CSV kosong.');
  }
  const delimiter = detectDelimiter(raw);
  const records = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    delimiter,
    relax_column_count: true,
  }) as Record<string, string>[];

  if (records.length === 0) {
    throw new Error('Tidak ada baris data di file CSV.');
  }

  const headers = Object.keys(records[0]);
  return {
    headers,
    rows: records,
    total_baris: records.length,
  };
}

function findColumn(headers: string[], candidates: string[]): string | undefined {
  const lowerMap = new Map(headers.map((h) => [h.toLowerCase().trim(), h]));
  for (const c of candidates) {
    if (lowerMap.has(c)) return lowerMap.get(c);
  }
  for (const h of headers) {
    const low = h.toLowerCase();
    if (candidates.some((c) => low.includes(c))) return h;
  }
  return undefined;
}

export interface ParsedBarangCsvRow {
  nama: string;
  kategori: string;
  satuan: string;
  harga_modal: number;
  harga_jual: number;
}

/**
 * Parse CSV daftar barang.
 * Mendukung nama kolom fleksibel: nama/nama_barang, kategori, satuan, harga_modal/modal, harga_jual/jual.
 */
export function parseCsvBarang(buffer: Buffer): {
  valid: ParsedBarangCsvRow[];
  errors: string[];
} {
  const { headers, rows } = parseCsvGeneric(buffer);
  const colNama = findColumn(headers, ['nama', 'nama_barang', 'barang', 'item']);
  const colKategori = findColumn(headers, ['kategori', 'category', 'kelompok']);
  const colSatuan = findColumn(headers, ['satuan', 'unit']);
  const colModal = findColumn(headers, ['harga_modal', 'modal', 'beli', 'harga_beli']);
  const colJual = findColumn(headers, ['harga_jual', 'jual', 'harga']);

  if (!colNama || !colModal || !colJual) {
    throw new Error(
      'CSV harus memiliki kolom nama, harga_modal (atau modal), dan harga_jual (atau jual).'
    );
  }

  const valid: ParsedBarangCsvRow[] = [];
  const errors: string[] = [];

  rows.forEach((row, idx) => {
    const lineNo = idx + 2;
    const nama = (row[colNama] || '').trim();
    const kategori = colKategori ? (row[colKategori] || '').trim() || 'Umum' : 'Umum';
    const satuan = colSatuan ? (row[colSatuan] || '').trim() || 'pcs' : 'pcs';
    const modal = parseRupiah(row[colModal] || '');
    const jual = parseRupiah(row[colJual] || '');

    if (!nama) {
      errors.push(`Baris ${lineNo}: nama barang kosong.`);
      return;
    }
    if (modal === null || modal < 0 || jual === null || jual < 0) {
      errors.push(`Baris ${lineNo} (${nama}): harga modal/jual tidak valid.`);
      return;
    }
    valid.push({ nama, kategori, satuan, harga_modal: modal, harga_jual: jual });
  });

  return { valid, errors };
}

/**
 * Normalisasi berbagai format tanggal merchant QRIS ke 'YYYY-MM-DD':
 * - YYYY-MM-DD (atau YYYY-MM-DD HH:mm:ss)
 * - DD/MM/YYYY atau DD-MM-YYYY (umum di CSV merchant Indonesia)
 * - YYYY/MM/DD
 */
export function parseTanggalFleksibel(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Ambil bagian tanggal saja (sebelum spasi atau 'T')
  const datePart = trimmed.split(/[\sT]/)[0];

  // Format YYYY-MM-DD atau YYYY/MM/DD
  const isoMatch = datePart.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    const candidate = `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
    return isValidDateStr(candidate) ? candidate : null;
  }

  // Format DD/MM/YYYY atau DD-MM-YYYY
  const idMatch = datePart.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (idMatch) {
    const candidate = `${idMatch[3]}-${idMatch[2].padStart(2, '0')}-${idMatch[1].padStart(2, '0')}`;
    return isValidDateStr(candidate) ? candidate : null;
  }

  return null;
}
