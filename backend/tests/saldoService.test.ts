import { describe, it, expect } from 'vitest';
import { hitungSaldoKantong } from '../src/models/services/saldoService.js';

describe('saldoService - hitungSaldoKantong', () => {
  it('menghitung saldo LACI, KAS_IBU, QRIS, utang supplier, dan kasbon pembeli dengan tepat', () => {
    const hasil = hitungSaldoKantong({
      receh_awal_laci: 50_000,
      receh_tutup_hari_terakhir: 60_000,
      saldo_awal_kas_ibu: 1_000_000,
      saldo_awal_qris: 100_000,
      total_utang_awal_supplier: 200_000,
      total_kasbon_awal_pembeli: 50_000,
      mutasi: [
        // Bawa pagi: KAS_IBU -> LACI 200k
        { jenis: 'BAWA_PAGI', jumlah: 200_000, dari_kantong: 'KAS_IBU', ke_kantong: 'LACI', status: 'TERKONFIRMASI' },
        // Setoran malam: LACI -> KAS_IBU 1.380k
        { jenis: 'SETORAN_MALAM', jumlah: 1_380_000, dari_kantong: 'LACI', ke_kantong: 'KAS_IBU', status: 'TERKONFIRMASI' },
        // Prive malam dari KAS_IBU 30k
        { jenis: 'PRIVE', jumlah: 30_000, dari_kantong: 'KAS_IBU', ke_kantong: 'PRIVE', status: 'TERKONFIRMASI' },
        // Kulakan utang 500k
        { jenis: 'KULAKAN_UTANG', jumlah: 500_000, dari_kantong: 'UTANG_SUPPLIER', ke_kantong: 'BARANG', status: 'TERKONFIRMASI' },
        // Bayar utang 300k dari KAS_IBU
        { jenis: 'BAYAR_UTANG', jumlah: 300_000, dari_kantong: 'KAS_IBU', ke_kantong: 'UTANG_SUPPLIER', status: 'TERKONFIRMASI' },
        // QRIS masuk 75k
        { jenis: 'QRIS_MASUK', jumlah: 75_000, dari_kantong: 'PEMBELI', ke_kantong: 'QRIS', status: 'TERKONFIRMASI' },
        // Kasbon baru 40k & pelunasan 25k
        { jenis: 'KASBON_BARU', jumlah: 40_000, dari_kantong: 'BARANG', ke_kantong: 'KASBON', status: 'TERKONFIRMASI' },
        { jenis: 'PELUNASAN_KASBON', jumlah: 25_000, dari_kantong: 'KASBON', ke_kantong: 'LACI', status: 'TERKONFIRMASI' },
        // DRAF harus diabaikan
        { jenis: 'QRIS_MASUK', jumlah: 999_000, dari_kantong: 'PEMBELI', ke_kantong: 'QRIS', status: 'DRAF' },
      ],
    });

    expect(hasil.laci).toBe(60_000);
    // KAS_IBU = 1.000k - 200k + 1.380k - 30k - 300k = 1.850k
    expect(hasil.kas_ibu).toBe(1_850_000);
    // QRIS = 100k + 75k = 175k
    expect(hasil.qris).toBe(175_000);
    expect(hasil.total_uang_tunai_dan_qris).toBe(2_085_000);
    // Utang = 200k + 500k - 300k = 400k
    expect(hasil.sisa_utang_supplier).toBe(400_000);
    // Kasbon = 50k + 40k - 25k = 65k
    expect(hasil.sisa_kasbon_pembeli).toBe(65_000);
  });
});
