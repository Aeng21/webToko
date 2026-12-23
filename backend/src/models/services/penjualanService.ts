// Rumus penjualan harian (PASTI, selama semua uang keluar dari laci tercatat).
// Acuan: 02_SOLUSI_TOKO.md bagian 4.
//
//   laci awal       = receh ditinggal kemarin + uang dibawa pagi
//   laci akhir      = setoran malam + receh ditinggal malam ini
//   penjualan tunai = laci akhir - laci awal + uang keluar dari laci (selain retur)
//   penjualan total = penjualan tunai + QRIS
//
// Retur TIDAK ditambahkan: uang retur memang mengurangi isi laci, jadi hasilnya sudah penjualan bersih.
// Kasbon tidak dicatat di sistem (keputusan pengguna 2026-12-23).

export interface UangKeluarUntukRumus {
  jenis: string;
  dari_kantong: string;
  jumlah: number;
  status?: string;
}

export interface InputPenjualan {
  receh_kemarin: number;
  uang_dibawa_pagi: number;
  setoran_malam: number;
  receh_ditinggal: number;
  qris: number;
  uang_keluar: UangKeluarUntukRumus[];
}

export interface HasilPenjualan {
  laci_awal: number;
  laci_akhir: number;
  keluar_dari_laci: number;
  retur: number;
  penjualan_tunai: number;
  qris: number;
  penjualan_total: number;
  peringatan: string | null;
}

function terkonfirmasi(k: UangKeluarUntukRumus): boolean {
  return k.status === undefined || k.status === 'TERKONFIRMASI';
}

export function hitungPenjualanHarian(input: InputPenjualan): HasilPenjualan {
  const valid = input.uang_keluar.filter(terkonfirmasi);

  const laci_awal = input.receh_kemarin + input.uang_dibawa_pagi;
  const laci_akhir = input.setoran_malam + input.receh_ditinggal;

  const keluar_dari_laci = valid
    .filter((k) => k.dari_kantong === 'LACI' && k.jenis !== 'RETUR')
    .reduce((total, k) => total + k.jumlah, 0);

  const retur = valid
    .filter((k) => k.jenis === 'RETUR')
    .reduce((total, k) => total + k.jumlah, 0);

  const penjualan_tunai = laci_akhir - laci_awal + keluar_dari_laci;
  const penjualan_total = penjualan_tunai + input.qris;

  const peringatan =
    penjualan_tunai < 0
      ? 'Penjualan minus. Mungkin ada uang keluar yang belum dicatat, atau angka setoran salah ketik.'
      : null;

  return {
    laci_awal,
    laci_akhir,
    keluar_dari_laci,
    retur,
    penjualan_tunai,
    qris: input.qris,
    penjualan_total,
    peringatan,
  };
}

// ------------------------------------------------------------
// Hitung banyak hari sekaligus (untuk Laporan & Beranda).
// Receh kemarin = receh ditinggal pada hari tertutup sebelumnya,
// atau receh awal laci kalau belum ada hari sebelumnya.
// Hari "data lama" tidak ikut (tidak punya rincian).
// ------------------------------------------------------------
export interface TutupHariUntukRumus {
  tanggal: string;
  uang_dibawa_pagi: number;
  setoran_malam: number;
  receh_ditinggal: number;
  qris: number;
}

export interface PenjualanPerHari extends HasilPenjualan {
  tanggal: string;
  receh_kemarin: number;
}

export function hitungPenjualanBanyakHari(
  tutupHari: TutupHariUntukRumus[],
  uangKeluarPerTanggal: Map<string, UangKeluarUntukRumus[]>,
  recehAwalLaci: number
): PenjualanPerHari[] {
  const urut = [...tutupHari].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  let recehKemarin = recehAwalLaci;
  const hasil: PenjualanPerHari[] = [];

  for (const hari of urut) {
    const h = hitungPenjualanHarian({
      receh_kemarin: recehKemarin,
      uang_dibawa_pagi: hari.uang_dibawa_pagi,
      setoran_malam: hari.setoran_malam,
      receh_ditinggal: hari.receh_ditinggal,
      qris: hari.qris,
      uang_keluar: uangKeluarPerTanggal.get(hari.tanggal) ?? [],
    });
    hasil.push({ ...h, tanggal: hari.tanggal, receh_kemarin: recehKemarin });
    recehKemarin = hari.receh_ditinggal;
  }
  return hasil;
}
