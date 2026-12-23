// Metode Laba Kotor. Acuan: 03_PEGANGAN_METODE_LABA_KOTOR.txt
//
//   margin barang    = (harga jual - harga modal) / harga jual
//   bobot barang     = nilai kulakan barang / total nilai kulakan
//   margin rata-rata = jumlah (margin x bobot)
//   HPP perkiraan    = penjualan x (1 - margin rata-rata)
//   laba kotor       = penjualan - HPP
//   laba bersih      = laba kotor - biaya toko
//   prive            = ditampilkan terpisah (bukan biaya toko)

export interface BarangUntukMargin {
  id: number;
  nama: string;
  harga_modal: number;
  harga_jual: number;
}

export interface KulakanPerBarang {
  barang_id: number;
  nilai_kulakan: number;
}

export type MetodeMargin = 'TERTIMBANG' | 'RATA_RATA_BIASA' | 'KOSONG';

export interface HasilMargin {
  margin: number; // desimal, contoh 0.24
  margin_persen: number; // contoh 24.0 (1 angka di belakang koma)
  metode: MetodeMargin;
  keterangan: string;
}

export function hitungMarginBarang(b: { harga_modal: number; harga_jual: number }): number {
  if (b.harga_jual <= 0) return 0;
  return (b.harga_jual - b.harga_modal) / b.harga_jual;
}

export function hitungMarginRataRata(
  daftarBarang: BarangUntukMargin[],
  kulakanPerBarang: KulakanPerBarang[]
): HasilMargin {
  const barangValid = daftarBarang.filter((b) => b.harga_jual > 0);
  if (barangValid.length === 0) {
    return {
      margin: 0,
      margin_persen: 0,
      metode: 'KOSONG',
      keterangan: 'Belum ada barang dengan harga jual. Isi menu Barang dulu supaya untung bisa diperkirakan.',
    };
  }

  const kulakanMap = new Map<number, number>();
  for (const k of kulakanPerBarang) {
    if (k.nilai_kulakan > 0) {
      kulakanMap.set(k.barang_id, (kulakanMap.get(k.barang_id) ?? 0) + k.nilai_kulakan);
    }
  }

  const barangDikulak = barangValid.filter((b) => (kulakanMap.get(b.id) ?? 0) > 0);
  const totalKulakan = barangDikulak.reduce((t, b) => t + (kulakanMap.get(b.id) ?? 0), 0);

  if (totalKulakan > 0) {
    const margin = barangDikulak.reduce(
      (t, b) => t + hitungMarginBarang(b) * ((kulakanMap.get(b.id) ?? 0) / totalKulakan),
      0
    );
    return {
      margin,
      margin_persen: bulatkanPersen(margin),
      metode: 'TERTIMBANG',
      keterangan: `Rata-rata tertimbang dari rincian kulakan ${barangDikulak.length} barang.`,
    };
  }

  const margin = barangValid.reduce((t, b) => t + hitungMarginBarang(b), 0) / barangValid.length;
  return {
    margin,
    margin_persen: bulatkanPersen(margin),
    metode: 'RATA_RATA_BIASA',
    keterangan:
      'Belum ada rincian barang di catatan kulakan, jadi memakai rata-rata biasa dari semua barang. ' +
      'Angka akan lebih tepat kalau rincian barang kulakan diisi.',
  };
}

function bulatkanPersen(desimal: number): number {
  return Math.round(desimal * 1000) / 10;
}

export interface HasilLaba {
  penjualan: number;
  hpp: number;
  laba_kotor: number;
  biaya_toko: number;
  laba_bersih: number;
  prive: number;
}

export function hitungPerkiraanLaba(input: {
  penjualan: number;
  margin: number;
  biaya_toko: number;
  prive: number;
}): HasilLaba {
  const hpp = Math.round(input.penjualan * (1 - input.margin));
  const laba_kotor = input.penjualan - hpp;
  return {
    penjualan: input.penjualan,
    hpp,
    laba_kotor,
    biaya_toko: input.biaya_toko,
    laba_bersih: laba_kotor - input.biaya_toko,
    prive: input.prive,
  };
}
