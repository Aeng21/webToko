export const JENIS_KEJADIAN_LIST = [
  'BAWA_PAGI',
  'SETORAN_MALAM',
  'KULAKAN_TUNAI',
  'KULAKAN_UTANG',
  'BAYAR_UTANG',
  'BIAYA_TOKO',
  'PRIVE',
  'RETUR',
  'KASBON_BARU',
  'PELUNASAN_KASBON',
  'QRIS_MASUK',
] as const;

export type JenisKejadian = (typeof JENIS_KEJADIAN_LIST)[number];

export const KANTONG_LIST = [
  'LACI',
  'KAS_IBU',
  'QRIS',
  'BARANG',
  'UTANG_SUPPLIER',
  'KASBON',
  'BIAYA_TOKO',
  'PRIVE',
  'PEMBELI',
] as const;

export type Kantong = (typeof KANTONG_LIST)[number];

export const SUMBER_LIST = ['FORM', 'SUARA', 'TEKS'] as const;
export type SumberKejadian = (typeof SUMBER_LIST)[number];

export const STATUS_KEJADIAN_LIST = ['DRAF', 'TERKONFIRMASI'] as const;
export type StatusKejadian = (typeof STATUS_KEJADIAN_LIST)[number];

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

export const ATURAN_KEJADIAN: Record<JenisKejadian, AturanKejadian> = {
  KULAKAN_TUNAI: {
    jenis: 'KULAKAN_TUNAI',
    label: 'Kulakan Tunai (Belanja Stok)',
    deskripsi: 'Beli barang dagangan langsung bayar tunai dari Laci atau Kas Ibu.',
    dariOptions: ['LACI', 'KAS_IBU'],
    keKantong: 'BARANG',
    perluSupplier: 'opsional',
    perluPembeli: 'tidak',
    perluJatuhTempo: false,
    bisaFotoNota: true,
    bisaRincianBarang: true,
    tampilDiFormManual: true,
    kategoriSaran: ['Plastik & Kresek', 'Gelas & Sedotan', 'Perabotan', 'Lainnya'],
  },
  KULAKAN_UTANG: {
    jenis: 'KULAKAN_UTANG',
    label: 'Kulakan Utang (Bayar Nanti)',
    deskripsi: 'Ambil barang dari supplier, belum dibayar hari ini (utang bertambah).',
    dariOptions: ['UTANG_SUPPLIER'],
    keKantong: 'BARANG',
    perluSupplier: 'wajib',
    perluPembeli: 'tidak',
    perluJatuhTempo: true,
    bisaFotoNota: true,
    bisaRincianBarang: true,
    tampilDiFormManual: true,
    kategoriSaran: ['Plastik & Kresek', 'Gelas & Sedotan', 'Perabotan', 'Lainnya'],
  },
  BAYAR_UTANG: {
    jenis: 'BAYAR_UTANG',
    label: 'Bayar Utang Supplier',
    deskripsi: 'Membayar atau mencicil utang ke supplier dari Laci atau Kas Ibu.',
    dariOptions: ['LACI', 'KAS_IBU'],
    keKantong: 'UTANG_SUPPLIER',
    perluSupplier: 'wajib',
    perluPembeli: 'tidak',
    perluJatuhTempo: false,
    bisaFotoNota: true,
    bisaRincianBarang: false,
    tampilDiFormManual: true,
    kategoriSaran: ['Cicilan Utang', 'Pelunasan Utang'],
  },
  BIAYA_TOKO: {
    jenis: 'BIAYA_TOKO',
    label: 'Biaya Toko (Operasional)',
    deskripsi: 'Pengeluaran untuk jalannya toko: retribusi pasar, sewa, plastik bungkus, listrik.',
    dariOptions: ['LACI', 'KAS_IBU'],
    keKantong: 'BIAYA_TOKO',
    perluSupplier: 'tidak',
    perluPembeli: 'tidak',
    perluJatuhTempo: false,
    bisaFotoNota: true,
    bisaRincianBarang: false,
    tampilDiFormManual: true,
    kategoriSaran: ['Retribusi Pasar', 'Sewa Los', 'Plastik / Isolasi', 'Listrik / Kebersihan', 'Lainnya'],
  },
  PRIVE: {
    jenis: 'PRIVE',
    label: 'Uang untuk Pribadi (Makan, Rokok, Rumah)',
    deskripsi: 'Uang toko yang dipakai kebutuhan pribadi/keluarga (dicatat terpisah dari biaya toko).',
    dariOptions: ['LACI', 'KAS_IBU'],
    keKantong: 'PRIVE',
    perluSupplier: 'tidak',
    perluPembeli: 'tidak',
    perluJatuhTempo: false,
    bisaFotoNota: false,
    bisaRincianBarang: false,
    tampilDiFormManual: true,
    kategoriSaran: ['Makan', 'Rokok', 'Kebutuhan Rumah', 'Bensin', 'Lainnya'],
  },
  RETUR: {
    jenis: 'RETUR',
    label: 'Retur ke Pembeli (Uang Dikembalikan)',
    deskripsi: 'Uang laci dikembalikan ke pembeli karena barang dikembalikan. Dicatat sebagai informasi.',
    dariOptions: ['LACI'],
    keKantong: 'PEMBELI',
    perluSupplier: 'tidak',
    perluPembeli: 'tidak',
    perluJatuhTempo: false,
    bisaFotoNota: false,
    bisaRincianBarang: false,
    tampilDiFormManual: true,
    kategoriSaran: ['Barang Rusak', 'Salah Ukuran', 'Batal Beli'],
  },
  QRIS_MASUK: {
    jenis: 'QRIS_MASUK',
    label: 'Penjualan lewat QRIS',
    deskripsi: 'Uang pembayaran pembeli yang masuk ke saldo QRIS.',
    dariOptions: ['PEMBELI'],
    keKantong: 'QRIS',
    perluSupplier: 'tidak',
    perluPembeli: 'tidak',
    perluJatuhTempo: false,
    bisaFotoNota: false,
    bisaRincianBarang: false,
    tampilDiFormManual: true,
    kategoriSaran: ['QRIS Harian'],
  },
  KASBON_BARU: {
    jenis: 'KASBON_BARU',
    label: 'Kasbon Pembeli (Belum Bayar)',
    deskripsi: 'Pembeli membawa barang dulu, bayarnya nanti.',
    dariOptions: ['BARANG'],
    keKantong: 'KASBON',
    perluSupplier: 'tidak',
    perluPembeli: 'wajib',
    perluJatuhTempo: false,
    bisaFotoNota: false,
    bisaRincianBarang: false,
    tampilDiFormManual: true,
    kategoriSaran: ['Kasbon'],
  },
  PELUNASAN_KASBON: {
    jenis: 'PELUNASAN_KASBON',
    label: 'Pelunasan Kasbon Pembeli',
    deskripsi: 'Pembeli membayar kasbonnya dan uang masuk ke Laci.',
    dariOptions: ['KASBON'],
    keKantong: 'LACI',
    perluSupplier: 'tidak',
    perluPembeli: 'wajib',
    perluJatuhTempo: false,
    bisaFotoNota: false,
    bisaRincianBarang: false,
    tampilDiFormManual: true,
    kategoriSaran: ['Bayar Kasbon'],
  },
  BAWA_PAGI: {
    jenis: 'BAWA_PAGI',
    label: 'Uang Dibawa Pagi (Kembalian)',
    deskripsi: 'Uang dari Kas Ibu yang dibawa ayah pagi hari ke Laci (otomatis dari Tutup Hari).',
    dariOptions: ['KAS_IBU'],
    keKantong: 'LACI',
    perluSupplier: 'tidak',
    perluPembeli: 'tidak',
    perluJatuhTempo: false,
    bisaFotoNota: false,
    bisaRincianBarang: false,
    tampilDiFormManual: false,
    kategoriSaran: [],
  },
  SETORAN_MALAM: {
    jenis: 'SETORAN_MALAM',
    label: 'Setoran Malam ke Ibu',
    deskripsi: 'Uang dari Laci yang diserahkan ayah ke Kas Ibu malam hari (otomatis dari Tutup Hari).',
    dariOptions: ['LACI'],
    keKantong: 'KAS_IBU',
    perluSupplier: 'tidak',
    perluPembeli: 'tidak',
    perluJatuhTempo: false,
    bisaFotoNota: false,
    bisaRincianBarang: false,
    tampilDiFormManual: false,
    kategoriSaran: [],
  },
};
