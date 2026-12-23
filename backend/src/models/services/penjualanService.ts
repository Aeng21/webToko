import { JenisKejadian, Kantong, StatusKejadian } from '../../config/constants.js';
import { formatRupiah } from '../../utils/rupiah.js';

export interface KejadianUntukRumus {
  jenis: JenisKejadian;
  jumlah: number;
  dari_kantong: Kantong | null;
  ke_kantong: Kantong | null;
  status: StatusKejadian;
}

export interface InputHitungPenjualan {
  receh_ditinggal_kemarin: number;
  uang_dibawa_pagi: number;
  setoran_malam: number;
  receh_ditinggal_hari_ini: number;
  kejadian_hari_ini: KejadianUntukRumus[];
}

export interface LangkahRincian {
  label: string;
  rumus: string;
  nilai: number;
  keterangan: string;
}

export interface HasilHitungPenjualan {
  laci_awal: number;
  laci_akhir: number;
  keluar_dari_laci: number;
  uang_masuk_laci: number;
  pelunasan_kasbon_ke_laci: number;
  penjualan_tunai: number;
  qris_masuk: number;
  kasbon_baru: number;
  penjualan_total: number;
  retur_info: number;
  ada_peringatan: boolean;
  peringatan: string | null;
  rincian_langkah: LangkahRincian[];
}

/**
 * Rumus Penjualan Harian (PASTI, selama semua uang keluar laci tercatat).
 * Mengacu persis pada 02_SOLUSI_TOKO.md bagian 4:
 *   laci_awal        = receh_ditinggal_kemarin + uang_dibawa_pagi
 *   laci_akhir       = setoran_malam + receh_ditinggal_hari_ini
 *   keluar_dari_laci = jumlah semua kejadian TERKONFIRMASI hari itu yang dari_kantong = LACI,
 *                      KECUALI SETORAN_MALAM dan KECUALI RETUR
 *   uang_masuk_laci  = laci_akhir - laci_awal + keluar_dari_laci
 *   penjualan_tunai  = uang_masuk_laci - pelunasan_kasbon_ke_laci
 *   penjualan_total  = penjualan_tunai + qris_masuk + kasbon_baru
 *
 * Retur TIDAK ditambahkan kembali karena sudah mengurangi isi laci (hasilnya penjualan bersih).
 */
export function hitungPenjualanHarian(input: InputHitungPenjualan): HasilHitungPenjualan {
  const terkonfirmasi = input.kejadian_hari_ini.filter((k) => k.status === 'TERKONFIRMASI');

  const laci_awal = input.receh_ditinggal_kemarin + input.uang_dibawa_pagi;
  const laci_akhir = input.setoran_malam + input.receh_ditinggal_hari_ini;

  const keluar_dari_laci = terkonfirmasi
    .filter(
      (k) =>
        k.dari_kantong === 'LACI' &&
        k.jenis !== 'SETORAN_MALAM' &&
        k.jenis !== 'RETUR'
    )
    .reduce((sum, k) => sum + k.jumlah, 0);

  const pelunasan_kasbon_ke_laci = terkonfirmasi
    .filter((k) => k.jenis === 'PELUNASAN_KASBON' && k.ke_kantong === 'LACI')
    .reduce((sum, k) => sum + k.jumlah, 0);

  const qris_masuk = terkonfirmasi
    .filter((k) => k.jenis === 'QRIS_MASUK')
    .reduce((sum, k) => sum + k.jumlah, 0);

  const kasbon_baru = terkonfirmasi
    .filter((k) => k.jenis === 'KASBON_BARU')
    .reduce((sum, k) => sum + k.jumlah, 0);

  const retur_info = terkonfirmasi
    .filter((k) => k.jenis === 'RETUR')
    .reduce((sum, k) => sum + k.jumlah, 0);

  const uang_masuk_laci = laci_akhir - laci_awal + keluar_dari_laci;
  const penjualan_tunai = uang_masuk_laci - pelunasan_kasbon_ke_laci;
  const penjualan_total = penjualan_tunai + qris_masuk + kasbon_baru;

  const ada_peringatan = uang_masuk_laci < 0 || penjualan_tunai < 0;
  const peringatan = ada_peringatan
    ? 'Kemungkinan ada uang keluar yang belum dicatat.'
    : null;

  const rincian_langkah: LangkahRincian[] = [
    {
      label: 'Uang di laci saat mulai (pagi)',
      rumus: `Receh kemarin ${formatRupiah(input.receh_ditinggal_kemarin)} + uang dibawa pagi ${formatRupiah(input.uang_dibawa_pagi)}`,
      nilai: laci_awal,
      keterangan: 'Total uang modal kembalian yang ada di laci sejak pagi.',
    },
    {
      label: 'Uang di laci saat tutup (malam)',
      rumus: `Setoran malam ${formatRupiah(input.setoran_malam)} + receh ditinggal ${formatRupiah(input.receh_ditinggal_hari_ini)}`,
      nilai: laci_akhir,
      keterangan: 'Total uang fisik yang tersisa saat toko tutup.',
    },
    {
      label: 'Uang keluar dari laci hari ini',
      rumus: 'Semua pengeluaran dari Laci (selain setoran malam & retur)',
      nilai: keluar_dari_laci,
      keterangan: 'Ditambahkan kembali karena uang ini berasal dari pembeli, hanya sudah dipakai siang hari.',
    },
    {
      label: 'Total uang masuk ke laci',
      rumus: `${formatRupiah(laci_akhir)} - ${formatRupiah(laci_awal)} + ${formatRupiah(keluar_dari_laci)}`,
      nilai: uang_masuk_laci,
      keterangan: 'Seluruh uang tunai yang masuk ke laci hari ini.',
    },
    {
      label: 'Penjualan tunai hari ini',
      rumus:
        pelunasan_kasbon_ke_laci > 0
          ? `${formatRupiah(uang_masuk_laci)} - pelunasan kasbon ${formatRupiah(pelunasan_kasbon_ke_laci)}`
          : `Sama dengan uang masuk laci (${formatRupiah(uang_masuk_laci)})`,
      nilai: penjualan_tunai,
      keterangan:
        retur_info > 0
          ? `Sudah bersih setelah retur ${formatRupiah(retur_info)} (retur tidak perlu ditambah lagi).`
          : 'Hasil penjualan tunai bersih dari laci.',
    },
    {
      label: 'Total Penjualan Hari Ini (Pasti)',
      rumus: `Tunai ${formatRupiah(penjualan_tunai)} + QRIS ${formatRupiah(qris_masuk)} + Kasbon baru ${formatRupiah(kasbon_baru)}`,
      nilai: penjualan_total,
      keterangan: 'Gabungan penjualan tunai, QRIS, dan pembeli yang ngebon hari ini.',
    },
  ];

  return {
    laci_awal,
    laci_akhir,
    keluar_dari_laci,
    uang_masuk_laci,
    pelunasan_kasbon_ke_laci,
    penjualan_tunai,
    qris_masuk,
    kasbon_baru,
    penjualan_total,
    retur_info,
    ada_peringatan,
    peringatan,
    rincian_langkah,
  };
}
