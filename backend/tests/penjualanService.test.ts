import { describe, it, expect } from 'vitest';
import {
  hitungPenjualanHarian,
  KejadianUntukRumus,
} from '../src/models/services/penjualanService.js';

describe('penjualanService - hitungPenjualanHarian', () => {
  it('menghitung contoh persis dari 02_SOLUSI_TOKO.md bagian 4 -> penjualan tunai 1.500.000', () => {
    const kejadian: KejadianUntukRumus[] = [
      // Kulakan tunai dari laci 300.000
      {
        jenis: 'KULAKAN_TUNAI',
        jumlah: 300_000,
        dari_kantong: 'LACI',
        ke_kantong: 'BARANG',
        status: 'TERKONFIRMASI',
      },
      // Makan (prive) dari laci 20.000
      {
        jenis: 'PRIVE',
        jumlah: 20_000,
        dari_kantong: 'LACI',
        ke_kantong: 'PRIVE',
        status: 'TERKONFIRMASI',
      },
      // Mutasi otomatis bawa pagi & setoran malam tidak boleh dihitung sebagai keluar laci
      {
        jenis: 'BAWA_PAGI',
        jumlah: 200_000,
        dari_kantong: 'KAS_IBU',
        ke_kantong: 'LACI',
        status: 'TERKONFIRMASI',
      },
      {
        jenis: 'SETORAN_MALAM',
        jumlah: 1_380_000,
        dari_kantong: 'LACI',
        ke_kantong: 'KAS_IBU',
        status: 'TERKONFIRMASI',
      },
    ];

    const hasil = hitungPenjualanHarian({
      receh_ditinggal_kemarin: 50_000,
      uang_dibawa_pagi: 200_000,
      setoran_malam: 1_380_000,
      receh_ditinggal_hari_ini: 50_000,
      kejadian_hari_ini: kejadian,
    });

    expect(hasil.laci_awal).toBe(250_000);
    expect(hasil.laci_akhir).toBe(1_430_000);
    expect(hasil.keluar_dari_laci).toBe(320_000);
    expect(hasil.uang_masuk_laci).toBe(1_500_000);
    expect(hasil.penjualan_tunai).toBe(1_500_000);
    expect(hasil.penjualan_total).toBe(1_500_000);
    expect(hasil.ada_peringatan).toBe(false);
    expect(hasil.peringatan).toBeNull();
  });

  it('tidak menambahkan kembali RETUR (penjualan bersih) namun tetap mencatat retur_info', () => {
    const kejadian: KejadianUntukRumus[] = [
      {
        jenis: 'KULAKAN_TUNAI',
        jumlah: 300_000,
        dari_kantong: 'LACI',
        ke_kantong: 'BARANG',
        status: 'TERKONFIRMASI',
      },
      {
        jenis: 'PRIVE',
        jumlah: 20_000,
        dari_kantong: 'LACI',
        ke_kantong: 'PRIVE',
        status: 'TERKONFIRMASI',
      },
      // Retur 25.000 sudah mengurangi setoran malam jadi 1.355.000
      {
        jenis: 'RETUR',
        jumlah: 25_000,
        dari_kantong: 'LACI',
        ke_kantong: 'PEMBELI',
        status: 'TERKONFIRMASI',
      },
    ];

    const hasil = hitungPenjualanHarian({
      receh_ditinggal_kemarin: 50_000,
      uang_dibawa_pagi: 200_000,
      setoran_malam: 1_355_000,
      receh_ditinggal_hari_ini: 50_000,
      kejadian_hari_ini: kejadian,
    });

    expect(hasil.keluar_dari_laci).toBe(320_000);
    expect(hasil.penjualan_tunai).toBe(1_475_000); // Penjualan bersih: 1.500.000 - 25.000 retur
    expect(hasil.retur_info).toBe(25_000);
  });

  it('menangani kasbon baru, pelunasan kasbon ke laci, dan QRIS dengan benar', () => {
    const kejadian: KejadianUntukRumus[] = [
      {
        jenis: 'PELUNASAN_KASBON',
        jumlah: 100_000,
        dari_kantong: 'KASBON',
        ke_kantong: 'LACI',
        status: 'TERKONFIRMASI',
      },
      {
        jenis: 'KASBON_BARU',
        jumlah: 75_000,
        dari_kantong: 'BARANG',
        ke_kantong: 'KASBON',
        status: 'TERKONFIRMASI',
      },
      {
        jenis: 'QRIS_MASUK',
        jumlah: 150_000,
        dari_kantong: 'PEMBELI',
        ke_kantong: 'QRIS',
        status: 'TERKONFIRMASI',
      },
    ];

    const hasil = hitungPenjualanHarian({
      receh_ditinggal_kemarin: 50_000,
      uang_dibawa_pagi: 200_000,
      setoran_malam: 1_000_000,
      receh_ditinggal_hari_ini: 50_000,
      kejadian_hari_ini: kejadian,
    });

    // laci_awal = 250k, laci_akhir = 1.050k -> uang_masuk_laci = 800k
    // penjualan_tunai = 800k - 100k pelunasan kasbon = 700k
    // penjualan_total = 700k + 150k QRIS + 75k kasbon baru = 925k
    expect(hasil.uang_masuk_laci).toBe(800_000);
    expect(hasil.pelunasan_kasbon_ke_laci).toBe(100_000);
    expect(hasil.penjualan_tunai).toBe(700_000);
    expect(hasil.qris_masuk).toBe(150_000);
    expect(hasil.kasbon_baru).toBe(75_000);
    expect(hasil.penjualan_total).toBe(925_000);
  });

  it('tidak memasukkan KULAKAN_UTANG dan PRIVE dari KAS_IBU ke keluar_dari_laci', () => {
    const kejadian: KejadianUntukRumus[] = [
      // Kulakan utang tidak mengurangi uang laci
      {
        jenis: 'KULAKAN_UTANG',
        jumlah: 500_000,
        dari_kantong: 'UTANG_SUPPLIER',
        ke_kantong: 'BARANG',
        status: 'TERKONFIRMASI',
      },
      // Prive dari KAS_IBU (misal beli rokok malam hari dari uang yang sudah disetor)
      {
        jenis: 'PRIVE',
        jumlah: 35_000,
        dari_kantong: 'KAS_IBU',
        ke_kantong: 'PRIVE',
        status: 'TERKONFIRMASI',
      },
      // Bayar utang dari KAS_IBU juga tidak mengurangi laci
      {
        jenis: 'BAYAR_UTANG',
        jumlah: 200_000,
        dari_kantong: 'KAS_IBU',
        ke_kantong: 'UTANG_SUPPLIER',
        status: 'TERKONFIRMASI',
      },
      // Biaya toko dari LACI HARUS ikut keluar_dari_laci
      {
        jenis: 'BIAYA_TOKO',
        jumlah: 10_000,
        dari_kantong: 'LACI',
        ke_kantong: 'BIAYA_TOKO',
        status: 'TERKONFIRMASI',
      },
    ];

    const hasil = hitungPenjualanHarian({
      receh_ditinggal_kemarin: 50_000,
      uang_dibawa_pagi: 200_000,
      setoran_malam: 1_200_000,
      receh_ditinggal_hari_ini: 50_000,
      kejadian_hari_ini: kejadian,
    });

    expect(hasil.keluar_dari_laci).toBe(10_000);
    expect(hasil.penjualan_tunai).toBe(1_010_000);
  });

  it('mengabaikan kejadian berstatus DRAF', () => {
    const kejadian: KejadianUntukRumus[] = [
      {
        jenis: 'KULAKAN_TUNAI',
        jumlah: 400_000,
        dari_kantong: 'LACI',
        ke_kantong: 'BARANG',
        status: 'DRAF',
      },
      {
        jenis: 'QRIS_MASUK',
        jumlah: 50_000,
        dari_kantong: 'PEMBELI',
        ke_kantong: 'QRIS',
        status: 'DRAF',
      },
    ];

    const hasil = hitungPenjualanHarian({
      receh_ditinggal_kemarin: 50_000,
      uang_dibawa_pagi: 200_000,
      setoran_malam: 500_000,
      receh_ditinggal_hari_ini: 50_000,
      kejadian_hari_ini: kejadian,
    });

    expect(hasil.keluar_dari_laci).toBe(0);
    expect(hasil.qris_masuk).toBe(0);
    expect(hasil.penjualan_total).toBe(300_000);
  });

  it('memberikan peringatan jika hasil penjualan tunai negatif', () => {
    const hasil = hitungPenjualanHarian({
      receh_ditinggal_kemarin: 50_000,
      uang_dibawa_pagi: 300_000,
      setoran_malam: 100_000,
      receh_ditinggal_hari_ini: 50_000,
      kejadian_hari_ini: [],
    });

    // laci_awal = 350k, laci_akhir = 150k -> -200k
    expect(hasil.penjualan_tunai).toBe(-200_000);
    expect(hasil.ada_peringatan).toBe(true);
    expect(hasil.peringatan).toBe('Kemungkinan ada uang keluar yang belum dicatat.');
  });
});
