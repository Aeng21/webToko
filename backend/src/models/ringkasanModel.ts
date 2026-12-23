// Mengambil data dari database lalu menghitungnya memakai rumus di models/services/.
// Dipakai oleh Beranda, Tutup Hari, Laporan, Supplier, dan Stok Opname.
import PengaturanModel from './pengaturanModel.js';
import TutupHariModel from './tutupHariModel.js';
import KejadianModel, { Kejadian } from './kejadianModel.js';
import SupplierModel, { Supplier } from './supplierModel.js';
import BarangModel from './barangModel.js';
import StokOpnameModel from './stokOpnameModel.js';
import {
  hitungPenjualanBanyakHari,
  hitungPenjualanHarian,
  HasilPenjualan,
  PenjualanPerHari,
  UangKeluarUntukRumus,
} from './services/penjualanService.js';
import { hitungMarginRataRata, hitungPerkiraanLaba, HasilMargin } from './services/labaService.js';
import { hitungSaldo, HasilSaldo } from './services/saldoService.js';
import { hitungUtangSupplier, HasilUtang } from './services/utangService.js';
import { hitungPerkiraanNilaiBarang } from './services/stokService.js';
import { hariIniWib, tambahHari } from '../utils/tanggal.js';

const BULAN_BOBOT_MARGIN = 3; // rincian kulakan 3 bulan terakhir dipakai sebagai bobot

export type UtangSupplier = Supplier & HasilUtang;

export interface PerkiraanNilaiBarang {
  tanggal_opname: string | null;
  nilai_opname: number | null;
  kulakan_sejak_opname: number;
  penjualan_sejak_opname: number;
  hpp_sejak_opname: number;
  nilai_barang: number | null;
}

function kelompokkanPerTanggal(daftar: Kejadian[]): Map<string, UangKeluarUntukRumus[]> {
  const map = new Map<string, UangKeluarUntukRumus[]>();
  for (const k of daftar) {
    const isi = map.get(k.tanggal) ?? [];
    isi.push(k);
    map.set(k.tanggal, isi);
  }
  return map;
}

function jumlahkan(daftar: Kejadian[], jenis: string[]): number {
  return daftar
    .filter((k) => k.status === 'TERKONFIRMASI' && jenis.includes(k.jenis))
    .reduce((t, k) => t + k.jumlah, 0);
}

class RingkasanModel {
  static async recehAwal(): Promise<number> {
    const p = await PengaturanModel.get();
    return p?.receh_awal_laci ?? 0;
  }

  // Receh kemarin untuk satu tanggal
  static async recehKemarin(tanggal: string): Promise<number> {
    return (await TutupHariModel.getRecehSebelum(tanggal)) ?? (await RingkasanModel.recehAwal());
  }

  // Hitung penjualan satu hari dari angka yang diberikan (untuk pratinjau di Tutup Hari)
  static async hitungSatuHari(
    tanggal: string,
    isi: { uang_dibawa_pagi: number; setoran_malam: number; receh_ditinggal: number; qris: number }
  ): Promise<HasilPenjualan & { receh_kemarin: number }> {
    const receh_kemarin = await RingkasanModel.recehKemarin(tanggal);
    const uang_keluar = await KejadianModel.getByTanggal(tanggal);
    const hasil = hitungPenjualanHarian({ ...isi, receh_kemarin, uang_keluar });
    return { ...hasil, receh_kemarin };
  }

  // Penjualan semua hari yang sudah ditutup sampai tanggal tertentu
  static async penjualanSampai(sampai: string): Promise<PenjualanPerHari[]> {
    const [tutup, kejadian, recehAwal] = await Promise.all([
      TutupHariModel.getHariBiasaSampai(sampai),
      KejadianModel.getSampai(sampai),
      RingkasanModel.recehAwal(),
    ]);
    return hitungPenjualanBanyakHari(tutup, kelompokkanPerTanggal(kejadian), recehAwal);
  }

  static async saldoSampai(sampai: string): Promise<HasilSaldo> {
    const [pengaturan, tutup, kejadian] = await Promise.all([
      PengaturanModel.get(),
      TutupHariModel.getHariBiasaSampai(sampai),
      KejadianModel.getSampai(sampai),
    ]);
    return hitungSaldo({
      receh_awal_laci: pengaturan?.receh_awal_laci ?? 0,
      uang_awal_ibu: pengaturan?.uang_awal_ibu ?? 0,
      tutup_hari: tutup,
      receh_terakhir: tutup.length ? tutup[tutup.length - 1].receh_ditinggal : null,
      uang_keluar: kejadian,
    });
  }

  static async utangPerSupplier(): Promise<UtangSupplier[]> {
    const [daftar, mutasi] = await Promise.all([SupplierModel.getAll(), KejadianModel.getUtangSemua()]);
    return daftar.map((s) => {
      const milikSupplier = mutasi
        .filter((m) => m.supplier_id === s.id)
        .map((m) => ({
          tanggal: m.tanggal,
          jenis: m.jenis as 'KULAKAN_UTANG' | 'BAYAR_UTANG',
          jumlah: m.jumlah,
          jatuh_tempo: m.jatuh_tempo,
        }));
      return { ...s, ...hitungUtangSupplier(s.utang_awal, milikSupplier) };
    });
  }

  static async margin(sampai: string): Promise<HasilMargin> {
    const dari = tambahHari(sampai, -30 * BULAN_BOBOT_MARGIN);
    const [barang, kulakan] = await Promise.all([
      BarangModel.getAll(),
      KejadianModel.getKulakanPerBarang(dari, sampai),
    ]);
    return hitungMarginRataRata(barang, kulakan);
  }

  // Perkiraan nilai barang di rak pada akhir tanggal tertentu.
  // sebelumSaja = true dipakai saat mencatat stok opname baru (bandingkan dengan opname sebelumnya).
  static async perkiraanNilaiBarang(sampai: string, sebelumSaja = false): Promise<PerkiraanNilaiBarang> {
    const [opname, kejadian, penjualan, margin] = await Promise.all([
      StokOpnameModel.getTerakhir(sampai, sebelumSaja),
      KejadianModel.getSampai(sampai),
      RingkasanModel.penjualanSampai(sampai),
      RingkasanModel.margin(sampai),
    ]);
    const mulai = opname?.tanggal ?? '0000-00-00';
    const kulakan = jumlahkan(
      kejadian.filter((k) => k.tanggal > mulai),
      ['KULAKAN_TUNAI', 'KULAKAN_UTANG']
    );
    const totalPenjualan = penjualan.filter((p) => p.tanggal > mulai).reduce((t, p) => t + p.penjualan_total, 0);
    const hasil = hitungPerkiraanNilaiBarang({
      nilai_opname_terakhir: opname?.nilai_hitung ?? null,
      kulakan_sejak_opname: kulakan,
      penjualan_sejak_opname: totalPenjualan,
      margin: margin.margin,
    });
    return {
      tanggal_opname: opname?.tanggal ?? null,
      nilai_opname: opname?.nilai_hitung ?? null,
      kulakan_sejak_opname: kulakan,
      penjualan_sejak_opname: totalPenjualan,
      ...hasil,
    };
  }

  static async laporan(dari: string, sampai: string) {
    const [semuaPenjualan, kejadian, saldo, utang, margin, nilaiBarang, dataLama, tertutup] = await Promise.all([
      RingkasanModel.penjualanSampai(sampai),
      KejadianModel.getRange(dari, sampai),
      RingkasanModel.saldoSampai(sampai),
      RingkasanModel.utangPerSupplier(),
      RingkasanModel.margin(sampai),
      RingkasanModel.perkiraanNilaiBarang(sampai),
      TutupHariModel.getDataLamaRange(dari, sampai),
      TutupHariModel.getTanggalTertutup(dari, sampai),
    ]);

    const perHari = semuaPenjualan.filter((p) => p.tanggal >= dari);
    const penjualan_tunai = perHari.reduce((t, p) => t + p.penjualan_tunai, 0);
    const qris = perHari.reduce((t, p) => t + p.qris, 0);
    const penjualan_total = penjualan_tunai + qris;

    const uang_keluar = {
      kulakan_tunai: jumlahkan(kejadian, ['KULAKAN_TUNAI']),
      kulakan_utang: jumlahkan(kejadian, ['KULAKAN_UTANG']),
      bayar_utang: jumlahkan(kejadian, ['BAYAR_UTANG']),
      biaya_toko: jumlahkan(kejadian, ['BIAYA_TOKO']),
      prive: jumlahkan(kejadian, ['PRIVE']),
      retur: jumlahkan(kejadian, ['RETUR']),
    };
    const uang_jadi_barang = uang_keluar.kulakan_tunai + uang_keluar.kulakan_utang;

    const laba =
      margin.metode === 'KOSONG'
        ? null
        : hitungPerkiraanLaba({
            penjualan: penjualan_total,
            margin: margin.margin,
            biaya_toko: uang_keluar.biaya_toko,
            prive: uang_keluar.prive,
          });

    // Hari yang ada uang keluar tapi belum ditutup -> penjualannya belum terhitung
    const hari_belum_ditutup = [...new Set(kejadian.map((k) => k.tanggal))].filter((t) => !tertutup.has(t));

    return {
      dari,
      sampai,
      jumlah_hari_ditutup: perHari.length,
      penjualan: { tunai: penjualan_tunai, qris, total: penjualan_total },
      per_hari: perHari.map((p) => ({
        tanggal: p.tanggal,
        penjualan_tunai: p.penjualan_tunai,
        qris: p.qris,
        penjualan_total: p.penjualan_total,
        peringatan: p.peringatan,
      })),
      uang_keluar,
      uang_jadi_barang,
      saldo,
      utang: {
        total: utang.reduce((t, s) => t + s.sisa, 0),
        per_supplier: utang.filter((s) => s.sisa !== 0),
      },
      margin,
      laba,
      nilai_barang: nilaiBarang,
      data_lama: {
        jumlah_hari: dataLama.length,
        total_setoran: dataLama.reduce((t, d) => t + d.setoran_malam, 0),
      },
      hari_belum_ditutup,
    };
  }

  static async beranda() {
    const hariIni = hariIniWib();
    const pengaturan = await PengaturanModel.get();
    if (!pengaturan) {
      return { sudah_diatur: false, hari_ini: hariIni };
    }

    const [penjualan, utang, saldo] = await Promise.all([
      RingkasanModel.penjualanSampai(hariIni),
      RingkasanModel.utangPerSupplier(),
      RingkasanModel.saldoSampai(hariIni),
    ]);

    // Hari yang belum ditutup: 7 hari terakhir (mulai dari tanggal mulai), tidak termasuk hari ini
    const tertutup = await TutupHariModel.getTanggalTertutup(tambahHari(hariIni, -7), hariIni);
    const belumDitutup: string[] = [];
    for (let i = 1; i <= 7; i++) {
      const t = tambahHari(hariIni, -i);
      if (t >= pengaturan.tanggal_mulai && !tertutup.has(t)) belumDitutup.push(t);
    }

    const batasJatuhTempo = tambahHari(hariIni, 3);
    const utangJatuhTempo = utang
      .filter((s) => s.jatuh_tempo_terdekat !== null && s.jatuh_tempo_terdekat <= batasJatuhTempo)
      .map((s) => ({ nama: s.nama, sisa: s.sisa, jatuh_tempo: s.jatuh_tempo_terdekat }));

    const terakhir = penjualan.length ? penjualan[penjualan.length - 1] : null;

    return {
      sudah_diatur: true,
      hari_ini: hariIni,
      pengaturan,
      hari_ini_sudah_ditutup: tertutup.has(hariIni),
      penjualan_terakhir: terakhir
        ? { tanggal: terakhir.tanggal, total: terakhir.penjualan_total, tunai: terakhir.penjualan_tunai, qris: terakhir.qris }
        : null,
      hari_belum_ditutup: belumDitutup,
      utang_jatuh_tempo: utangJatuhTempo,
      total_utang: utang.reduce((t, s) => t + s.sisa, 0),
      saldo,
    };
  }
}

export default RingkasanModel;
