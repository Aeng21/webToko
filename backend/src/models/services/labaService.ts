import { RowDataPacket } from 'mysql2';
import db from '../../config/database.js';
import PengaturanModel from '../pengaturanModel.js';
import { addMonthsWib, getTodayWib } from '../../utils/dateWib.js';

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

export interface RincianMarginBarang {
  barang_id: number;
  nama: string;
  margin: number;
  nilai_kulakan: number;
  bobot: number;
}

export interface HasilMarginRata2 {
  margin_rata2: number; // desimal, mis. 0.24
  margin_persen: number; // persen, mis. 24.0
  metode: 'MANUAL' | 'TERTIMBANG' | 'RATA_RATA_BIASA' | 'KOSONG';
  keterangan: string;
  periode_bobot_bulan: number;
  rincian_barang: RincianMarginBarang[];
}

export interface HasilPerkiraanLaba {
  penjualan_total: number;
  margin_rata2: number;
  margin_persen: number;
  hpp_perkiraan: number;
  laba_kotor_perkiraan: number;
  biaya_toko: number;
  laba_bersih_perkiraan: number;
  prive: number;
}

/**
 * Hitung margin rata-rata sesuai Metode Laba Kotor (03_PEGANGAN_METODE_LABA_KOTOR.txt):
 *   margin_barang = (harga_jual - harga_modal) / harga_jual
 *   bobot_barang  = nilai_kulakan_barang / total_nilai_kulakan
 *   margin_rata2  = SUM(margin_barang * bobot_barang)
 * Jika margin manual diisi di pengaturan -> menimpa hitungan.
 * Jika belum ada rincian kulakan per barang -> pakai rata-rata biasa + keterangan.
 */
export function hitungMarginRata2(input: {
  barang_list: BarangUntukMargin[];
  kulakan_per_barang: KulakanPerBarang[];
  margin_manual_persen: number | null;
  periode_bobot_bulan?: number;
}): HasilMarginRata2 {
  const periodeBulan = input.periode_bobot_bulan ?? 3;

  if (input.margin_manual_persen !== null && Number.isFinite(input.margin_manual_persen)) {
    const desimal = input.margin_manual_persen / 100;
    return {
      margin_rata2: desimal,
      margin_persen: Math.round(input.margin_manual_persen * 100) / 100,
      metode: 'MANUAL',
      keterangan: `Menggunakan margin manual (${input.margin_manual_persen}%) yang diatur di menu Pengaturan.`,
      periode_bobot_bulan: periodeBulan,
      rincian_barang: [],
    };
  }

  const barangValid = input.barang_list.filter((b) => b.harga_jual > 0);
  if (barangValid.length === 0) {
    return {
      margin_rata2: 0,
      margin_persen: 0,
      metode: 'KOSONG',
      keterangan: 'Belum ada daftar barang dengan harga jual untuk menghitung margin perkiraan.',
      periode_bobot_bulan: periodeBulan,
      rincian_barang: [],
    };
  }

  const kulakanMap = new Map<number, number>();
  for (const k of input.kulakan_per_barang) {
    if (k.nilai_kulakan > 0) {
      kulakanMap.set(k.barang_id, (kulakanMap.get(k.barang_id) || 0) + k.nilai_kulakan);
    }
  }

  const barangDenganKulakan = barangValid.filter((b) => (kulakanMap.get(b.id) || 0) > 0);
  const totalNilaiKulakan = barangDenganKulakan.reduce(
    (sum, b) => sum + (kulakanMap.get(b.id) || 0),
    0
  );

  if (totalNilaiKulakan > 0) {
    let marginTertimbang = 0;
    const rincian: RincianMarginBarang[] = barangDenganKulakan.map((b) => {
      const margin = (b.harga_jual - b.harga_modal) / b.harga_jual;
      const nilaiKulakan = kulakanMap.get(b.id) || 0;
      const bobot = nilaiKulakan / totalNilaiKulakan;
      marginTertimbang += margin * bobot;
      return {
        barang_id: b.id,
        nama: b.nama,
        margin,
        nilai_kulakan: nilaiKulakan,
        bobot,
      };
    });

    return {
      margin_rata2: marginTertimbang,
      margin_persen: Math.round(marginTertimbang * 10000) / 100,
      metode: 'TERTIMBANG',
      keterangan: `Dihitung rata-rata tertimbang dari rincian kulakan ${periodeBulan} bulan terakhir (${barangDenganKulakan.length} barang).`,
      periode_bobot_bulan: periodeBulan,
      rincian_barang: rincian.sort((a, b) => b.nilai_kulakan - a.nilai_kulakan),
    };
  }

  // Fallback: rata-rata biasa dari seluruh barang aktif
  const totalMargin = barangValid.reduce(
    (sum, b) => sum + (b.harga_jual - b.harga_modal) / b.harga_jual,
    0
  );
  const rataBiasa = totalMargin / barangValid.length;

  return {
    margin_rata2: rataBiasa,
    margin_persen: Math.round(rataBiasa * 10000) / 100,
    metode: 'RATA_RATA_BIASA',
    keterangan: `Belum ada data rincian kulakan per barang dalam ${periodeBulan} bulan terakhir, sehingga memakai rata-rata biasa dari ${barangValid.length} barang.`,
    periode_bobot_bulan: periodeBulan,
    rincian_barang: barangValid.map((b) => ({
      barang_id: b.id,
      nama: b.nama,
      margin: (b.harga_jual - b.harga_modal) / b.harga_jual,
      nilai_kulakan: 0,
      bobot: 1 / barangValid.length,
    })),
  };
}

/**
 * Hitung perkiraan HPP, laba kotor, dan laba bersih (Metode Laba Kotor).
 */
export function hitungPerkiraanLaba(input: {
  penjualan_total: number;
  biaya_toko: number;
  margin_rata2: number;
  prive?: number;
}): HasilPerkiraanLaba {
  const hpp_perkiraan = Math.round(input.penjualan_total * (1 - input.margin_rata2));
  const laba_kotor_perkiraan = input.penjualan_total - hpp_perkiraan;
  const laba_bersih_perkiraan = laba_kotor_perkiraan - input.biaya_toko;

  return {
    penjualan_total: input.penjualan_total,
    margin_rata2: input.margin_rata2,
    margin_persen: Math.round(input.margin_rata2 * 10000) / 100,
    hpp_perkiraan,
    laba_kotor_perkiraan,
    biaya_toko: input.biaya_toko,
    laba_bersih_perkiraan,
    prive: input.prive ?? 0,
  };
}

/**
 * Ambil margin rata-rata dari database pada periode pengaturan terakhir sampai tanggal acuan.
 */
export async function getMarginRata2DariDb(sampaiTanggal?: string): Promise<HasilMarginRata2> {
  const acuan = sampaiTanggal || getTodayWib();
  const pengaturan = await PengaturanModel.get();
  const dariTanggal = addMonthsWib(acuan, -pengaturan.periode_bobot_bulan);

  const [barangRows] = await db.query<RowDataPacket[]>(
    'SELECT id, nama, harga_modal, harga_jual FROM barang WHERE aktif = 1'
  );
  const barangList: BarangUntukMargin[] = barangRows.map((r) => ({
    id: Number(r.id),
    nama: String(r.nama),
    harga_modal: Number(r.harga_modal),
    harga_jual: Number(r.harga_jual),
  }));

  const [kulakanRows] = await db.query<RowDataPacket[]>(
    `SELECT kd.barang_id, SUM(kd.subtotal) AS nilai_kulakan
     FROM kulakan_detail kd
     JOIN kejadian k ON k.id = kd.kejadian_id
     WHERE k.status = 'TERKONFIRMASI'
       AND k.jenis IN ('KULAKAN_TUNAI', 'KULAKAN_UTANG')
       AND k.tanggal >= ? AND k.tanggal <= ?
     GROUP BY kd.barang_id`,
    [dariTanggal, acuan]
  );

  const kulakanPerBarang: KulakanPerBarang[] = kulakanRows.map((r) => ({
    barang_id: Number(r.barang_id),
    nilai_kulakan: Number(r.nilai_kulakan),
  }));

  return hitungMarginRata2({
    barang_list: barangList,
    kulakan_per_barang: kulakanPerBarang,
    margin_manual_persen: pengaturan.margin_manual_persen,
    periode_bobot_bulan: pengaturan.periode_bobot_bulan,
  });
}
