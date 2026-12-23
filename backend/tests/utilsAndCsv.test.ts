import { describe, it, expect } from 'vitest';
import { formatRupiah, parseRupiah } from '../src/utils/rupiah.js';
import { parseCsvBarang, parseTanggalFleksibel } from '../src/models/services/csvService.js';

describe('rupiah utils', () => {
  it('memparsing berbagai format input rupiah menjadi integer', () => {
    expect(parseRupiah('1380000')).toBe(1_380_000);
    expect(parseRupiah('1.380.000')).toBe(1_380_000);
    expect(parseRupiah('Rp1.380.000')).toBe(1_380_000);
    expect(parseRupiah('Rp 50.000,00')).toBe(50_000);
    expect(parseRupiah(250_000)).toBe(250_000);
    expect(parseRupiah('abc')).toBeNull();
  });

  it('memformat integer rupiah dengan pemisah titik', () => {
    expect(formatRupiah(1_380_000)).toBe('Rp1.380.000');
    expect(formatRupiah(0)).toBe('Rp0');
    expect(formatRupiah(-25_000)).toBe('-Rp25.000');
  });
});

describe('csvService', () => {
  it('membaca CSV barang dengan koma maupun titik koma (format Excel Indonesia)', () => {
    const csvSemicolon = Buffer.from(
      'nama;kategori;satuan;harga_modal;harga_jual\nKresek 24;Plastik;pak;8.000;10.000\nEmber;Perabot;pcs;20000;30000',
      'utf-8'
    );
    const res = parseCsvBarang(csvSemicolon);
    expect(res.errors).toHaveLength(0);
    expect(res.valid).toHaveLength(2);
    expect(res.valid[0]).toEqual({
      nama: 'Kresek 24',
      kategori: 'Plastik',
      satuan: 'pak',
      harga_modal: 8_000,
      harga_jual: 10_000,
    });
  });

  it('mengenali format tanggal fleksibel dari CSV QRIS', () => {
    expect(parseTanggalFleksibel('2026-12-21 14:30:00')).toBe('2026-12-21');
    expect(parseTanggalFleksibel('21/12/2026')).toBe('2026-12-21');
    expect(parseTanggalFleksibel('5-1-2026 09:00')).toBe('2026-01-05');
    expect(parseTanggalFleksibel('bukan-tanggal')).toBeNull();
  });
});
