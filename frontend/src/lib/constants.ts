export type JenisKejadian =
  | 'BAWA_PAGI'
  | 'SETORAN_MALAM'
  | 'KULAKAN_TUNAI'
  | 'KULAKAN_UTANG'
  | 'BAYAR_UTANG'
  | 'BIAYA_TOKO'
  | 'PRIVE'
  | 'RETUR'
  | 'KASBON_BARU'
  | 'PELUNASAN_KASBON'
  | 'QRIS_MASUK';

export type Kantong =
  | 'LACI'
  | 'KAS_IBU'
  | 'QRIS'
  | 'BARANG'
  | 'UTANG_SUPPLIER'
  | 'KASBON'
  | 'BIAYA_TOKO'
  | 'PRIVE'
  | 'PEMBELI';

export interface AturanKejadian {
  jenis: JenisKejadian;
  label: string;
  deskripsi: string;
  dariOptions: Kantong[];
  keKantong: Kantong;
  perluSupplier: 'wajib' | 'opsional' | 'tidak';
  perluPembeli: 'wajib' | 'tidak';
  perluJatuhTempo: boolean;
  bisaFotoNota: boolean;
  bisaRincianBarang: boolean;
  tampilDiFormManual: boolean;
  kategoriSaran: string[];
}

export const LABEL_KANTONG: Record<Kantong, string> = {
  LACI: 'Laci Toko',
  KAS_IBU: 'Kas Ibu (di rumah)',
  QRIS: 'QRIS',
  BARANG: 'Stok Barang',
  UTANG_SUPPLIER: 'Utang Supplier',
  KASBON: 'Kasbon Pembeli',
  BIAYA_TOKO: 'Biaya Toko',
  PRIVE: 'Uang Pribadi (Prive)',
  PEMBELI: 'Pembeli',
};

export const LABEL_JENIS_SINGKAT: Record<JenisKejadian, string> = {
  KULAKAN_TUNAI: 'Kulakan Tunai',
  KULAKAN_UTANG: 'Kulakan Utang',
  BAYAR_UTANG: 'Bayar Utang Supplier',
  BIAYA_TOKO: 'Biaya Toko',
  PRIVE: 'Uang Pribadi (Makan/Rokok)',
  RETUR: 'Retur ke Pembeli',
  QRIS_MASUK: 'Penjualan QRIS',
  KASBON_BARU: 'Kasbon Pembeli',
  PELUNASAN_KASBON: 'Bayar Kasbon',
  BAWA_PAGI: 'Uang Dibawa Pagi',
  SETORAN_MALAM: 'Setoran Malam',
};

export const WARNA_BADGE_JENIS: Record<JenisKejadian, string> = {
  KULAKAN_TUNAI: 'bg-blue-100 text-blue-800',
  KULAKAN_UTANG: 'bg-orange-100 text-orange-800',
  BAYAR_UTANG: 'bg-amber-100 text-amber-800',
  BIAYA_TOKO: 'bg-slate-200 text-slate-800',
  PRIVE: 'bg-purple-100 text-purple-800',
  RETUR: 'bg-rose-100 text-rose-800',
  QRIS_MASUK: 'bg-emerald-100 text-emerald-800',
  KASBON_BARU: 'bg-yellow-100 text-yellow-800',
  PELUNASAN_KASBON: 'bg-teal-100 text-teal-800',
  BAWA_PAGI: 'bg-sky-100 text-sky-800',
  SETORAN_MALAM: 'bg-indigo-100 text-indigo-800',
};
