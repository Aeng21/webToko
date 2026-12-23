import ExcelJS from 'exceljs';
import TutupHariModel from '../tutupHariModel.js';
import KejadianModel, { Kejadian } from '../kejadianModel.js';
import { hitungPenjualanHarian } from './penjualanService.js';
import {
  getMarginRata2DariDb,
  hitungPerkiraanLaba,
  HasilMarginRata2,
  HasilPerkiraanLaba,
} from './labaService.js';
import { getSaldoKantongDariDb, HasilSaldoKantong } from './saldoService.js';
import { getPerkiraanStokDariDb } from './stokOpnameService.js';
import { listDatesBetween } from '../../utils/dateWib.js';
import { formatRupiah } from '../../utils/rupiah.js';

export interface BarisLaporanHarian {
  tanggal: string;
  status_hari: 'LENGKAP' | 'BELUM_LENGKAP' | 'DATA_LAMA';
  penjualan_tunai: number | null;
  qris_masuk: number;
  kasbon_baru: number;
  penjualan_total: number | null;
  setoran_malam: number | null;
  keluar_kulakan_tunai: number;
  keluar_bayar_utang: number;
  keluar_biaya_toko: number;
  keluar_prive: number;
  keluar_retur: number;
  kulakan_utang: number;
  ada_peringatan: boolean;
}

export interface HasilLaporan {
  periode: {
    dari: string;
    sampai: string;
    mode: string;
  };
  uang_masuk_pasti: {
    penjualan_tunai: number;
    qris_masuk: number;
    kasbon_baru: number;
    penjualan_total: number;
  };
  uang_keluar_pasti: {
    kulakan_tunai: number;
    bayar_utang: number;
    biaya_toko: number;
    prive: number;
    retur: number;
    total_keluar_selain_retur: number;
  };
  uang_jadi_barang_pasti: {
    kulakan_tunai: number;
    kulakan_utang: number;
    total_kulakan: number;
  };
  saldo_kantong_pasti: HasilSaldoKantong;
  perkiraan_laba: HasilPerkiraanLaba;
  margin_info: HasilMarginRata2;
  perkiraan_nilai_barang: number;
  jumlah_hari_lengkap: number;
  jumlah_hari_belum_lengkap: number;
  jumlah_hari_data_lama: number;
  rincian_harian: BarisLaporanHarian[];
}

export async function generateLaporan(
  dari: string,
  sampai: string,
  mode: string
): Promise<HasilLaporan> {
  const semuaTanggal = listDatesBetween(dari, sampai);
  const tutupHariList = await TutupHariModel.findRange(dari, sampai, true);
  const tutupHariMap = new Map(tutupHariList.map((th) => [th.tanggal, th]));

  const kejadianPeriode = await KejadianModel.findAll({
    dari,
    sampai,
    status: 'TERKONFIRMASI',
  });

  const kejadianPerTanggal = new Map<string, Kejadian[]>();
  for (const k of kejadianPeriode) {
    const arr = kejadianPerTanggal.get(k.tanggal) || [];
    arr.push(k);
    kejadianPerTanggal.set(k.tanggal, arr);
  }

  let totalPenjualanTunai = 0;
  let totalQris = 0;
  let totalKasbonBaru = 0;
  let totalPenjualan = 0;

  let totalKulakanTunai = 0;
  let totalKulakanUtang = 0;
  let totalBayarUtang = 0;
  let totalBiayaToko = 0;
  let totalPrive = 0;
  let totalRetur = 0;

  let jumlahHariLengkap = 0;
  let jumlahHariBelumLengkap = 0;
  let jumlahHariDataLama = 0;

  // Ambil receh awal sebelum tanggal 'dari' sekali saja lalu teruskan hari per hari
  let recehBerjalan = await TutupHariModel.getRecehSebelumnya(dari);

  const rincianHarian: BarisLaporanHarian[] = [];

  for (const tgl of semuaTanggal) {
    const th = tutupHariMap.get(tgl);
    const kjHari = kejadianPerTanggal.get(tgl) || [];

    const sumJenis = (jenis: Kejadian['jenis']) =>
      kjHari.filter((k) => k.jenis === jenis).reduce((s, k) => s + k.jumlah, 0);

    const qrisHari = sumJenis('QRIS_MASUK');
    const kasbonBaruHari = sumJenis('KASBON_BARU');
    const kulakanTunaiHari = sumJenis('KULAKAN_TUNAI');
    const kulakanUtangHari = sumJenis('KULAKAN_UTANG');
    const bayarUtangHari = sumJenis('BAYAR_UTANG');
    const biayaTokoHari = sumJenis('BIAYA_TOKO');
    const priveHari = sumJenis('PRIVE');
    const returHari = sumJenis('RETUR');

    totalKulakanTunai += kulakanTunaiHari;
    totalKulakanUtang += kulakanUtangHari;
    totalBayarUtang += bayarUtangHari;
    totalBiayaToko += biayaTokoHari;
    totalPrive += priveHari;
    totalRetur += returHari;

    if (th && th.is_data_lama) {
      jumlahHariDataLama++;
      rincianHarian.push({
        tanggal: tgl,
        status_hari: 'DATA_LAMA',
        penjualan_tunai: null,
        qris_masuk: qrisHari,
        kasbon_baru: kasbonBaruHari,
        penjualan_total: null,
        setoran_malam: th.setoran_malam,
        keluar_kulakan_tunai: kulakanTunaiHari,
        keluar_bayar_utang: bayarUtangHari,
        keluar_biaya_toko: biayaTokoHari,
        keluar_prive: priveHari,
        keluar_retur: returHari,
        kulakan_utang: kulakanUtangHari,
        ada_peringatan: false,
      });
      continue;
    }

    if (th && th.status === 'DITUTUP') {
      const hitungan = hitungPenjualanHarian({
        receh_ditinggal_kemarin: recehBerjalan,
        uang_dibawa_pagi: th.uang_dibawa_pagi,
        setoran_malam: th.setoran_malam,
        receh_ditinggal_hari_ini: th.receh_ditinggal,
        kejadian_hari_ini: kjHari,
      });
      recehBerjalan = th.receh_ditinggal;

      totalPenjualanTunai += hitungan.penjualan_tunai;
      totalQris += hitungan.qris_masuk;
      totalKasbonBaru += hitungan.kasbon_baru;
      totalPenjualan += hitungan.penjualan_total;
      jumlahHariLengkap++;

      rincianHarian.push({
        tanggal: tgl,
        status_hari: 'LENGKAP',
        penjualan_tunai: hitungan.penjualan_tunai,
        qris_masuk: hitungan.qris_masuk,
        kasbon_baru: hitungan.kasbon_baru,
        penjualan_total: hitungan.penjualan_total,
        setoran_malam: th.setoran_malam,
        keluar_kulakan_tunai: kulakanTunaiHari,
        keluar_bayar_utang: bayarUtangHari,
        keluar_biaya_toko: biayaTokoHari,
        keluar_prive: priveHari,
        keluar_retur: returHari,
        kulakan_utang: kulakanUtangHari,
        ada_peringatan: hitungan.ada_peringatan,
      });
    } else {
      // Hari tanpa Tutup Hari atau status masih TERBUKA -> tandai "belum lengkap"
      if (th) {
        recehBerjalan = th.receh_ditinggal;
      }
      totalQris += qrisHari;
      totalKasbonBaru += kasbonBaruHari;
      totalPenjualan += qrisHari + kasbonBaruHari;
      jumlahHariBelumLengkap++;

      rincianHarian.push({
        tanggal: tgl,
        status_hari: 'BELUM_LENGKAP',
        penjualan_tunai: null,
        qris_masuk: qrisHari,
        kasbon_baru: kasbonBaruHari,
        penjualan_total: qrisHari + kasbonBaruHari > 0 ? qrisHari + kasbonBaruHari : null,
        setoran_malam: th ? th.setoran_malam : null,
        keluar_kulakan_tunai: kulakanTunaiHari,
        keluar_bayar_utang: bayarUtangHari,
        keluar_biaya_toko: biayaTokoHari,
        keluar_prive: priveHari,
        keluar_retur: returHari,
        kulakan_utang: kulakanUtangHari,
        ada_peringatan: false,
      });
    }
  }

  const [saldoKantong, marginInfo, stokInfo] = await Promise.all([
    getSaldoKantongDariDb(sampai),
    getMarginRata2DariDb(sampai),
    getPerkiraanStokDariDb(sampai, false),
  ]);

  const perkiraanLaba = hitungPerkiraanLaba({
    penjualan_total: totalPenjualan,
    biaya_toko: totalBiayaToko,
    margin_rata2: marginInfo.margin_rata2,
    prive: totalPrive,
  });

  return {
    periode: { dari, sampai, mode },
    uang_masuk_pasti: {
      penjualan_tunai: totalPenjualanTunai,
      qris_masuk: totalQris,
      kasbon_baru: totalKasbonBaru,
      penjualan_total: totalPenjualan,
    },
    uang_keluar_pasti: {
      kulakan_tunai: totalKulakanTunai,
      bayar_utang: totalBayarUtang,
      biaya_toko: totalBiayaToko,
      prive: totalPrive,
      retur: totalRetur,
      total_keluar_selain_retur: totalKulakanTunai + totalBayarUtang + totalBiayaToko + totalPrive,
    },
    uang_jadi_barang_pasti: {
      kulakan_tunai: totalKulakanTunai,
      kulakan_utang: totalKulakanUtang,
      total_kulakan: totalKulakanTunai + totalKulakanUtang,
    },
    saldo_kantong_pasti: saldoKantong,
    perkiraan_laba: perkiraanLaba,
    margin_info: marginInfo,
    perkiraan_nilai_barang: stokInfo.perkiraan.perkiraan_nilai_barang,
    jumlah_hari_lengkap: jumlahHariLengkap,
    jumlah_hari_belum_lengkap: jumlahHariBelumLengkap,
    jumlah_hari_data_lama: jumlahHariDataLama,
    rincian_harian: rincianHarian,
  };
}

function csvEscape(v: string | number | null): string {
  const s = v === null || v === undefined ? '' : String(v);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function eksporLaporanCsv(laporan: HasilLaporan): string {
  const lines: string[] = [];
  lines.push(`Laporan Keuangan Toko (${laporan.periode.dari} s.d. ${laporan.periode.sampai})`);
  lines.push('');
  lines.push('RINGKASAN,NILAI,KETERANGAN');
  lines.push(`Penjualan Tunai,${laporan.uang_masuk_pasti.penjualan_tunai},PASTI`);
  lines.push(`Penjualan QRIS,${laporan.uang_masuk_pasti.qris_masuk},PASTI`);
  lines.push(`Kasbon Baru,${laporan.uang_masuk_pasti.kasbon_baru},PASTI`);
  lines.push(`Total Penjualan,${laporan.uang_masuk_pasti.penjualan_total},PASTI`);
  lines.push(`Kulakan Tunai,${laporan.uang_keluar_pasti.kulakan_tunai},PASTI`);
  lines.push(`Kulakan Utang,${laporan.uang_jadi_barang_pasti.kulakan_utang},PASTI`);
  lines.push(`Total Belanja Barang,${laporan.uang_jadi_barang_pasti.total_kulakan},PASTI`);
  lines.push(`Bayar Utang Supplier,${laporan.uang_keluar_pasti.bayar_utang},PASTI`);
  lines.push(`Biaya Toko,${laporan.uang_keluar_pasti.biaya_toko},PASTI`);
  lines.push(`Uang Pribadi (Prive),${laporan.uang_keluar_pasti.prive},PASTI (Terpisah)`);
  lines.push(`Retur ke Pembeli,${laporan.uang_keluar_pasti.retur},PASTI (Info)`);
  lines.push(`Margin Rata-rata (%),${laporan.margin_info.margin_persen}%,PERKIRAAN`);
  lines.push(`Modal Barang Terjual / HPP (Perkiraan),${laporan.perkiraan_laba.hpp_perkiraan},PERKIRAAN`);
  lines.push(`Laba Kotor (Perkiraan),${laporan.perkiraan_laba.laba_kotor_perkiraan},PERKIRAAN`);
  lines.push(`Laba Bersih (Perkiraan),${laporan.perkiraan_laba.laba_bersih_perkiraan},PERKIRAAN`);
  lines.push(`Saldo Laci,${laporan.saldo_kantong_pasti.laci},PASTI`);
  lines.push(`Saldo Kas Ibu,${laporan.saldo_kantong_pasti.kas_ibu},PASTI`);
  lines.push(`Saldo QRIS,${laporan.saldo_kantong_pasti.qris},PASTI`);
  lines.push(`Sisa Utang Supplier,${laporan.saldo_kantong_pasti.sisa_utang_supplier},PASTI`);
  lines.push(`Sisa Kasbon Pembeli,${laporan.saldo_kantong_pasti.sisa_kasbon_pembeli},PASTI`);
  lines.push(`Perkiraan Nilai Barang di Rak,${laporan.perkiraan_nilai_barang},PERKIRAAN`);
  lines.push('');
  lines.push('RINCIAN HARIAN');
  lines.push(
    'Tanggal,Status,Penjualan Tunai,QRIS,Kasbon Baru,Total Penjualan,Setoran Malam,Kulakan Tunai,Kulakan Utang,Bayar Utang,Biaya Toko,Prive,Retur'
  );
  for (const r of laporan.rincian_harian) {
    lines.push(
      [
        r.tanggal,
        r.status_hari,
        r.penjualan_tunai,
        r.qris_masuk,
        r.kasbon_baru,
        r.penjualan_total,
        r.setoran_malam,
        r.keluar_kulakan_tunai,
        r.kulakan_utang,
        r.keluar_bayar_utang,
        r.keluar_biaya_toko,
        r.keluar_prive,
        r.keluar_retur,
      ]
        .map(csvEscape)
        .join(',')
    );
  }
  return '\uFEFF' + lines.join('\r\n');
}

export async function eksporLaporanExcel(laporan: HasilLaporan): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Aplikasi Keuangan Toko Plastik';

  const ws1 = wb.addWorksheet('Ringkasan Laporan');
  ws1.columns = [
    { header: 'Pos Laporan', key: 'pos', width: 38 },
    { header: 'Nilai (Rp)', key: 'nilai', width: 20 },
    { header: 'Jenis Angka', key: 'jenis', width: 22 },
  ];

  ws1.addRow({ pos: `Periode: ${laporan.periode.dari} s.d. ${laporan.periode.sampai}`, nilai: '', jenis: '' });
  ws1.addRow({ pos: 'Penjualan Tunai', nilai: laporan.uang_masuk_pasti.penjualan_tunai, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Penjualan QRIS', nilai: laporan.uang_masuk_pasti.qris_masuk, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Kasbon Baru', nilai: laporan.uang_masuk_pasti.kasbon_baru, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Total Penjualan', nilai: laporan.uang_masuk_pasti.penjualan_total, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Kulakan Tunai', nilai: laporan.uang_keluar_pasti.kulakan_tunai, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Kulakan Utang', nilai: laporan.uang_jadi_barang_pasti.kulakan_utang, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Total Belanja Barang (Tunai + Utang)', nilai: laporan.uang_jadi_barang_pasti.total_kulakan, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Bayar Utang Supplier', nilai: laporan.uang_keluar_pasti.bayar_utang, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Biaya Toko (Operasional)', nilai: laporan.uang_keluar_pasti.biaya_toko, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Uang Pribadi (Prive — Terpisah)', nilai: laporan.uang_keluar_pasti.prive, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Retur ke Pembeli (Info)', nilai: laporan.uang_keluar_pasti.retur, jenis: 'PASTI' });
  ws1.addRow({ pos: '', nilai: '', jenis: '' });
  ws1.addRow({ pos: `Margin Rata-rata (${laporan.margin_info.margin_persen}%)`, nilai: laporan.margin_info.keterangan, jenis: 'PERKIRAAN' });
  ws1.addRow({ pos: 'Modal Barang Terjual / HPP (Perkiraan)', nilai: laporan.perkiraan_laba.hpp_perkiraan, jenis: 'PERKIRAAN' });
  ws1.addRow({ pos: 'Laba Kotor (Perkiraan)', nilai: laporan.perkiraan_laba.laba_kotor_perkiraan, jenis: 'PERKIRAAN' });
  ws1.addRow({ pos: 'Laba Bersih (Perkiraan)', nilai: laporan.perkiraan_laba.laba_bersih_perkiraan, jenis: 'PERKIRAAN' });
  ws1.addRow({ pos: '', nilai: '', jenis: '' });
  ws1.addRow({ pos: 'Saldo Laci Toko', nilai: laporan.saldo_kantong_pasti.laci, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Saldo Kas Ibu', nilai: laporan.saldo_kantong_pasti.kas_ibu, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Saldo QRIS', nilai: laporan.saldo_kantong_pasti.qris, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Sisa Utang Supplier', nilai: laporan.saldo_kantong_pasti.sisa_utang_supplier, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Sisa Kasbon Pembeli', nilai: laporan.saldo_kantong_pasti.sisa_kasbon_pembeli, jenis: 'PASTI' });
  ws1.addRow({ pos: 'Perkiraan Nilai Barang di Rak', nilai: laporan.perkiraan_nilai_barang, jenis: 'PERKIRAAN' });

  ws1.getRow(1).font = { bold: true };

  const ws2 = wb.addWorksheet('Rincian Harian');
  ws2.columns = [
    { header: 'Tanggal', key: 'tanggal', width: 14 },
    { header: 'Status', key: 'status_hari', width: 16 },
    { header: 'Penjualan Tunai', key: 'penjualan_tunai', width: 18 },
    { header: 'QRIS', key: 'qris_masuk', width: 15 },
    { header: 'Kasbon Baru', key: 'kasbon_baru', width: 15 },
    { header: 'Total Penjualan', key: 'penjualan_total', width: 18 },
    { header: 'Setoran Malam', key: 'setoran_malam', width: 16 },
    { header: 'Kulakan Tunai', key: 'keluar_kulakan_tunai', width: 16 },
    { header: 'Kulakan Utang', key: 'kulakan_utang', width: 16 },
    { header: 'Bayar Utang', key: 'keluar_bayar_utang', width: 15 },
    { header: 'Biaya Toko', key: 'keluar_biaya_toko', width: 15 },
    { header: 'Prive', key: 'keluar_prive', width: 15 },
    { header: 'Retur', key: 'keluar_retur', width: 14 },
  ];
  ws2.getRow(1).font = { bold: true };

  for (const r of laporan.rincian_harian) {
    ws2.addRow({
      ...r,
      penjualan_tunai: r.penjualan_tunai ?? 'Belum lengkap',
      penjualan_total: r.penjualan_total ?? (r.status_hari === 'DATA_LAMA' ? `Data lama (${formatRupiah(r.setoran_malam || 0)})` : 'Belum lengkap'),
    });
  }

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
