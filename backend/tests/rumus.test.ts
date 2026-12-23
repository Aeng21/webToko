import { describe, it, expect } from 'vitest';
import { hitungPenjualanHarian, hitungPenjualanBanyakHari } from '../src/models/services/penjualanService.js';
import { hitungMarginRataRata, hitungPerkiraanLaba, hitungMarginBarang } from '../src/models/services/labaService.js';
import { hitungSaldo } from '../src/models/services/saldoService.js';
import { hitungUtangSupplier } from '../src/models/services/utangService.js';
import { hitungPerkiraanNilaiBarang } from '../src/models/services/stokService.js';

describe('Penjualan harian (02_SOLUSI_TOKO.md bagian 4)', () => {
  const contoh = {
    receh_kemarin: 50_000,
    uang_dibawa_pagi: 200_000,
    setoran_malam: 1_380_000,
    receh_ditinggal: 50_000,
    qris: 0,
    uang_keluar: [
      { jenis: 'KULAKAN_TUNAI', dari_kantong: 'LACI', jumlah: 300_000 },
      { jenis: 'PRIVE', dari_kantong: 'LACI', jumlah: 20_000 },
    ],
  };

  it('contoh dokumen: penjualan tunai Rp1.500.000', () => {
    const h = hitungPenjualanHarian(contoh);
    expect(h.laci_awal).toBe(250_000);
    expect(h.laci_akhir).toBe(1_430_000);
    expect(h.keluar_dari_laci).toBe(320_000);
    expect(h.penjualan_tunai).toBe(1_500_000);
    expect(h.peringatan).toBeNull();
  });

  it('contoh 03: QRIS 50rb -> penjualan total Rp1.550.000', () => {
    const h = hitungPenjualanHarian({ ...contoh, receh_kemarin: 0, receh_ditinggal: 0, qris: 50_000 });
    expect(h.penjualan_tunai).toBe(1_500_000);
    expect(h.penjualan_total).toBe(1_550_000);
  });

  it('uang keluar dari uang di rumah (KAS_IBU) tidak menambah penjualan', () => {
    const h = hitungPenjualanHarian({
      ...contoh,
      uang_keluar: [...contoh.uang_keluar, { jenis: 'PRIVE', dari_kantong: 'KAS_IBU', jumlah: 25_000 }],
    });
    expect(h.penjualan_tunai).toBe(1_500_000);
  });

  it('kulakan utang tidak mengurangi uang dan tidak menambah penjualan', () => {
    const h = hitungPenjualanHarian({
      ...contoh,
      uang_keluar: [...contoh.uang_keluar, { jenis: 'KULAKAN_UTANG', dari_kantong: 'UTANG_SUPPLIER', jumlah: 500_000 }],
    });
    expect(h.penjualan_tunai).toBe(1_500_000);
  });

  it('retur tidak ditambahkan kembali, hanya info', () => {
    const h = hitungPenjualanHarian({
      ...contoh,
      setoran_malam: 1_360_000,
      uang_keluar: [...contoh.uang_keluar, { jenis: 'RETUR', dari_kantong: 'LACI', jumlah: 20_000 }],
    });
    expect(h.penjualan_tunai).toBe(1_480_000);
    expect(h.retur).toBe(20_000);
  });

  it('kejadian DRAF (belum dicek Ibu) tidak dihitung', () => {
    const h = hitungPenjualanHarian({
      ...contoh,
      uang_keluar: [...contoh.uang_keluar, { jenis: 'PRIVE', dari_kantong: 'LACI', jumlah: 99_000, status: 'DRAF' }],
    });
    expect(h.penjualan_tunai).toBe(1_500_000);
  });

  it('penjualan minus memberi peringatan', () => {
    const h = hitungPenjualanHarian({ ...contoh, setoran_malam: 0, uang_keluar: [] });
    expect(h.penjualan_tunai).toBeLessThan(0);
    expect(h.peringatan).not.toBeNull();
  });

  it('banyak hari: receh kemarin diambil dari hari sebelumnya', () => {
    const hasil = hitungPenjualanBanyakHari(
      [
        { tanggal: '2026-12-02', uang_dibawa_pagi: 200_000, setoran_malam: 1_380_000, receh_ditinggal: 50_000, qris: 0 },
        { tanggal: '2026-12-01', uang_dibawa_pagi: 0, setoran_malam: 500_000, receh_ditinggal: 50_000, qris: 0 },
      ],
      new Map([['2026-12-02', contoh.uang_keluar]]),
      30_000
    );
    expect(hasil[0].tanggal).toBe('2026-12-01');
    expect(hasil[0].penjualan_tunai).toBe(520_000); // 550rb - 30rb
    expect(hasil[1].receh_kemarin).toBe(50_000);
    expect(hasil[1].penjualan_tunai).toBe(1_500_000);
  });
});

describe('Metode laba kotor (03_PEGANGAN_METODE_LABA_KOTOR.txt)', () => {
  const barang = [
    { id: 1, nama: 'Kantong kresek', harga_modal: 8_000, harga_jual: 10_000 },
    { id: 2, nama: 'Gelas plastik', harga_modal: 5_000, harga_jual: 7_000 },
    { id: 3, nama: 'Ember', harga_modal: 20_000, harga_jual: 30_000 },
  ];
  const kulakan = [
    { barang_id: 1, nilai_kulakan: 6_000_000 },
    { barang_id: 2, nilai_kulakan: 3_000_000 },
    { barang_id: 3, nilai_kulakan: 1_000_000 },
  ];

  it('margin tiap barang', () => {
    expect(hitungMarginBarang(barang[0])).toBeCloseTo(0.2, 5);
    expect(Math.round(hitungMarginBarang(barang[1]) * 100)).toBe(29);
    expect(Math.round(hitungMarginBarang(barang[2]) * 100)).toBe(33);
  });

  it('margin rata-rata tertimbang = 24% (dibulatkan)', () => {
    const m = hitungMarginRataRata(barang, kulakan);
    expect(m.metode).toBe('TERTIMBANG');
    expect(Math.round(m.margin * 100)).toBe(24);
  });

  it('tanpa rincian kulakan: rata-rata biasa = 27%', () => {
    const m = hitungMarginRataRata(barang, []);
    expect(m.metode).toBe('RATA_RATA_BIASA');
    expect(Math.round(m.margin * 100)).toBe(27);
  });

  it('tanpa barang: KOSONG', () => {
    expect(hitungMarginRataRata([], []).metode).toBe('KOSONG');
  });

  it('contoh satu hari: penjualan 1.550.000 x 24% = laba kotor Rp372.000', () => {
    const l = hitungPerkiraanLaba({ penjualan: 1_550_000, margin: 0.24, biaya_toko: 0, prive: 20_000 });
    expect(l.laba_kotor).toBe(372_000);
    expect(l.prive).toBe(20_000);
  });

  it('contoh seminggu: HPP 3,8 jt, laba kotor 1,2 jt, laba bersih 1 jt', () => {
    const l = hitungPerkiraanLaba({ penjualan: 5_000_000, margin: 0.24, biaya_toko: 200_000, prive: 300_000 });
    expect(l.hpp).toBe(3_800_000);
    expect(l.laba_kotor).toBe(1_200_000);
    expect(l.laba_bersih).toBe(1_000_000);
  });
});

describe('Saldo uang', () => {
  it('uang di Ibu = awal + setoran - bawa pagi - keluar dari uang di rumah', () => {
    const s = hitungSaldo({
      receh_awal_laci: 50_000,
      uang_awal_ibu: 1_000_000,
      tutup_hari: [{ uang_dibawa_pagi: 200_000, setoran_malam: 1_380_000, receh_ditinggal: 40_000, qris: 50_000 }],
      receh_terakhir: 40_000,
      uang_keluar: [
        { dari_kantong: 'LACI', jumlah: 300_000 },
        { dari_kantong: 'KAS_IBU', jumlah: 25_000 },
      ],
    });
    expect(s.uang_di_ibu).toBe(2_155_000);
    expect(s.laci).toBe(40_000);
    expect(s.qris).toBe(50_000);
  });

  it('belum ada tutup hari: laci = receh awal', () => {
    const s = hitungSaldo({ receh_awal_laci: 50_000, uang_awal_ibu: 0, tutup_hari: [], receh_terakhir: null, uang_keluar: [] });
    expect(s.laci).toBe(50_000);
  });
});

describe('Utang supplier', () => {
  it('sisa utang dan jatuh tempo terdekat (bayar melunasi yang paling lama dulu)', () => {
    const u = hitungUtangSupplier(0, [
      { tanggal: '2026-12-01', jenis: 'KULAKAN_UTANG', jumlah: 500_000, jatuh_tempo: '2026-12-08' },
      { tanggal: '2026-12-05', jenis: 'KULAKAN_UTANG', jumlah: 300_000, jatuh_tempo: '2026-12-12' },
      { tanggal: '2026-12-07', jenis: 'BAYAR_UTANG', jumlah: 500_000, jatuh_tempo: null },
    ]);
    expect(u.sisa).toBe(300_000);
    expect(u.jatuh_tempo_terdekat).toBe('2026-12-12');
  });

  it('utang awal dibayar dulu sebelum kulakan baru', () => {
    const u = hitungUtangSupplier(200_000, [
      { tanggal: '2026-12-01', jenis: 'KULAKAN_UTANG', jumlah: 500_000, jatuh_tempo: '2026-12-08' },
      { tanggal: '2026-12-02', jenis: 'BAYAR_UTANG', jumlah: 200_000, jatuh_tempo: null },
    ]);
    expect(u.sisa).toBe(500_000);
    expect(u.jatuh_tempo_terdekat).toBe('2026-12-08');
  });

  it('lunas: tidak ada jatuh tempo', () => {
    const u = hitungUtangSupplier(0, [
      { tanggal: '2026-12-01', jenis: 'KULAKAN_UTANG', jumlah: 500_000, jatuh_tempo: '2026-12-08' },
      { tanggal: '2026-12-02', jenis: 'BAYAR_UTANG', jumlah: 500_000, jatuh_tempo: null },
    ]);
    expect(u.sisa).toBe(0);
    expect(u.jatuh_tempo_terdekat).toBeNull();
  });
});

describe('Perkiraan nilai barang', () => {
  it('opname terakhir + kulakan - HPP perkiraan', () => {
    const r = hitungPerkiraanNilaiBarang({
      nilai_opname_terakhir: 10_000_000,
      kulakan_sejak_opname: 3_000_000,
      penjualan_sejak_opname: 5_000_000,
      margin: 0.24,
    });
    expect(r.hpp_sejak_opname).toBe(3_800_000);
    expect(r.nilai_barang).toBe(9_200_000);
  });

  it('belum pernah stok opname: belum bisa dihitung', () => {
    const r = hitungPerkiraanNilaiBarang({ nilai_opname_terakhir: null, kulakan_sejak_opname: 1, penjualan_sejak_opname: 1, margin: 0.2 });
    expect(r.nilai_barang).toBeNull();
  });
});
