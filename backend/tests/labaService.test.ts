import { describe, it, expect } from 'vitest';
import {
  hitungMarginRata2,
  hitungPerkiraanLaba,
  BarangUntukMargin,
} from '../src/models/services/labaService.js';

describe('labaService - Metode Laba Kotor (03_PEGANGAN_METODE_LABA_KOTOR.txt)', () => {
  const barangContoh: BarangUntukMargin[] = [
    { id: 1, nama: 'Kantong kresek', harga_modal: 8_000, harga_jual: 10_000 }, // 20%
    { id: 2, nama: 'Gelas plastik', harga_modal: 5_000, harga_jual: 7_000 }, // 28.5714%
    { id: 3, nama: 'Ember', harga_modal: 20_000, harga_jual: 30_000 }, // 33.3333%
  ];

  it('menghitung margin rata-rata tertimbang berdasarkan nilai kulakan per barang', () => {
    const marginRes = hitungMarginRata2({
      barang_list: barangContoh,
      kulakan_per_barang: [
        { barang_id: 1, nilai_kulakan: 6_000_000 }, // bobot 60%
        { barang_id: 2, nilai_kulakan: 3_000_000 }, // bobot 30%
        { barang_id: 3, nilai_kulakan: 1_000_000 }, // bobot 10%
      ],
      margin_manual_persen: null,
      periode_bobot_bulan: 3,
    });

    // 0.2 * 0.6 + (2/7) * 0.3 + (1/3) * 0.1 = 0.2390476... (~23.90% / 24%)
    expect(marginRes.metode).toBe('TERTIMBANG');
    expect(marginRes.margin_rata2).toBeCloseTo(0.2390476, 5);
    expect(marginRes.rincian_barang).toHaveLength(3);
    expect(marginRes.rincian_barang[0].bobot).toBeCloseTo(0.6, 5);
  });

  it('menggunakan rata-rata biasa dan memberi keterangan jika belum ada data kulakan per barang', () => {
    const marginRes = hitungMarginRata2({
      barang_list: barangContoh,
      kulakan_per_barang: [],
      margin_manual_persen: null,
      periode_bobot_bulan: 3,
    });

    // (0.2 + 2/7 + 1/3) / 3 = 0.2730158...
    expect(marginRes.metode).toBe('RATA_RATA_BIASA');
    expect(marginRes.margin_rata2).toBeCloseTo(0.2730158, 5);
    expect(marginRes.keterangan).toContain('rata-rata biasa');
  });

  it('menimpa hitungan dengan margin manual dari pengaturan jika diisi', () => {
    const marginRes = hitungMarginRata2({
      barang_list: barangContoh,
      kulakan_per_barang: [{ barang_id: 1, nilai_kulakan: 6_000_000 }],
      margin_manual_persen: 24,
    });

    expect(marginRes.metode).toBe('MANUAL');
    expect(marginRes.margin_rata2).toBeCloseTo(0.24, 6);
    expect(marginRes.margin_persen).toBe(24);
  });

  it('menghitung HPP perkiraan, laba kotor, laba bersih, dan memisahkan prive persis contoh pegangan', () => {
    // Contoh langkah 5 di 03_PEGANGAN_METODE_LABA_KOTOR.txt:
    // Penjualan 5.000.000, margin 24%, biaya toko 200.000, prive 300.000
    const hasil = hitungPerkiraanLaba({
      penjualan_total: 5_000_000,
      biaya_toko: 200_000,
      margin_rata2: 0.24,
      prive: 300_000,
    });

    expect(hasil.hpp_perkiraan).toBe(3_800_000);
    expect(hasil.laba_kotor_perkiraan).toBe(1_200_000);
    expect(hasil.laba_bersih_perkiraan).toBe(1_000_000);
    expect(hasil.prive).toBe(300_000);
  });
});
