import { apiGet } from '../lib/api.ts';
import { initProtectedPage, showToast } from '../lib/layout.ts';
import { isDarkMode } from '../lib/theme.ts';
import {
  formatRupiah,
  formatTanggalSingkat,
  getTodayWib,
} from '../lib/format.ts';

declare const Chart: {
  new (ctx: CanvasRenderingContext2D, config: unknown): { destroy(): void };
};

interface LaporanResponse {
  periode: { dari: string; sampai: string; mode: string };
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
  };
  uang_jadi_barang_pasti: {
    kulakan_tunai: number;
    kulakan_utang: number;
    total_kulakan: number;
  };
  saldo_kantong_pasti: {
    laci: number;
    kas_ibu: number;
    qris: number;
    sisa_utang_supplier: number;
    sisa_kasbon_pembeli: number;
  };
  perkiraan_laba: {
    hpp_perkiraan: number;
    laba_kotor_perkiraan: number;
    laba_bersih_perkiraan: number;
    prive: number;
  };
  margin_info: {
    margin_persen: number;
    metode: string;
    keterangan: string;
  };
  perkiraan_nilai_barang: number;
  jumlah_hari_lengkap: number;
  jumlah_hari_belum_lengkap: number;
  jumlah_hari_data_lama: number;
  rincian_harian: Array<{
    tanggal: string;
    status_hari: 'LENGKAP' | 'BELUM_LENGKAP' | 'DATA_LAMA';
    penjualan_tunai: number | null;
    qris_masuk: number;
    penjualan_total: number | null;
    setoran_malam: number | null;
    keluar_kulakan_tunai: number;
    kulakan_utang: number;
    keluar_prive: number;
    ada_peringatan: boolean;
  }>;
}

let chartInstance: { destroy(): void } | null = null;
let lastRincian: LaporanResponse['rincian_harian'] = [];

const modePeriode = document.getElementById('modePeriode') as HTMLSelectElement;
const wrapTanggalAcuan = document.getElementById('wrapTanggalAcuan') as HTMLDivElement;
const wrapBulanAcuan = document.getElementById('wrapBulanAcuan') as HTMLDivElement;
const wrapKustom = document.getElementById('wrapKustom') as HTMLDivElement;
const inputTanggalAcuan = document.getElementById('inputTanggalAcuan') as HTMLInputElement;
const inputBulanAcuan = document.getElementById('inputBulanAcuan') as HTMLInputElement;
const inputDari = document.getElementById('inputDari') as HTMLInputElement;
const inputSampai = document.getElementById('inputSampai') as HTMLInputElement;
const infoKelengkapan = document.getElementById('infoKelengkapan') as HTMLDivElement;

function updateFilterVisibility() {
  const m = modePeriode.value;
  wrapTanggalAcuan.classList.toggle('hidden', m === 'bulanan' || m === 'kustom');
  wrapBulanAcuan.classList.toggle('hidden', m !== 'bulanan');
  wrapKustom.classList.toggle('hidden', m !== 'kustom');
}

function buildQueryParams(): URLSearchParams {
  const qs = new URLSearchParams();
  qs.set('mode', modePeriode.value);
  if (modePeriode.value === 'bulanan') {
    qs.set('bulan', inputBulanAcuan.value);
  } else if (modePeriode.value === 'kustom') {
    qs.set('dari', inputDari.value);
    qs.set('sampai', inputSampai.value);
  } else {
    qs.set('tanggal', inputTanggalAcuan.value);
  }
  return qs;
}

function setText(id: string, text: string) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function renderChart(rincian: LaporanResponse['rincian_harian']) {
  lastRincian = rincian;
  const canvas = document.getElementById('chartPenjualan') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const dark = isDarkMode();
  const textColor = dark ? '#b7d4c6' : '#475569';
  const gridColor = dark ? 'rgba(52, 211, 153, 0.12)' : 'rgba(15, 23, 42, 0.06)';
  const barColor = dark ? '#10b981' : '#059669';

  const labels = rincian.map((r) => formatTanggalSingkat(r.tanggal));
  const dataPenjualan = rincian.map((r) => (r.status_hari === 'LENGKAP' ? r.penjualan_total || 0 : 0));

  chartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Penjualan Pasti (Rp)',
          data: dataPenjualan,
          backgroundColor: barColor,
          hoverBackgroundColor: '#34d399',
          borderRadius: 8,
          maxBarThickness: 40,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: textColor, font: { size: 14, weight: '700' } },
        },
        y: {
          beginAtZero: true,
          grid: { color: gridColor },
          ticks: {
            color: textColor,
            font: { size: 14, weight: '600' },
            callback: (val: number) => `Rp${(val / 1000).toLocaleString('id-ID')}rb`,
          },
        },
      },
    },
  });
}

window.addEventListener('theme-changed', () => {
  if (lastRincian.length > 0) renderChart(lastRincian);
});

async function loadLaporan() {
  try {
    const qs = buildQueryParams();
    const res = await apiGet<LaporanResponse>(`/api/laporan?${qs.toString()}`);
    const d = res.data!;

    infoKelengkapan.innerHTML = `
      <div class="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-slate-700">
        <span>Periode: <strong>${formatTanggalSingkat(d.periode.dari)} – ${formatTanggalSingkat(d.periode.sampai)}</strong></span>
        <span>•</span>
        <span class="text-emerald-700 font-semibold">${d.jumlah_hari_lengkap} hari lengkap</span>
        ${d.jumlah_hari_belum_lengkap > 0 ? `<span>•</span><span class="text-amber-700 font-bold">⚠️ ${d.jumlah_hari_belum_lengkap} hari belum lengkap</span>` : ''}
        ${d.jumlah_hari_data_lama > 0 ? `<span>•</span><span class="text-slate-500 font-semibold">📚 ${d.jumlah_hari_data_lama} hari data lama</span>` : ''}
      </div>
    `;

    // Angka PASTI
    setText('repTotalPenjualan', formatRupiah(d.uang_masuk_pasti.penjualan_total));
    setText('repJualTunai', formatRupiah(d.uang_masuk_pasti.penjualan_tunai));
    setText('repJualQris', formatRupiah(d.uang_masuk_pasti.qris_masuk));
    setText('repKasbonBaru', formatRupiah(d.uang_masuk_pasti.kasbon_baru));

    setText('repKulakanTunai', formatRupiah(d.uang_keluar_pasti.kulakan_tunai));
    setText('repBayarUtang', formatRupiah(d.uang_keluar_pasti.bayar_utang));
    setText('repBiayaToko', formatRupiah(d.uang_keluar_pasti.biaya_toko));
    setText('repPrive', formatRupiah(d.uang_keluar_pasti.prive));
    setText('repRetur', formatRupiah(d.uang_keluar_pasti.retur));

    setText('repTotalKulakan', formatRupiah(d.uang_jadi_barang_pasti.total_kulakan));
    setText('repKulakanUtang', formatRupiah(d.uang_jadi_barang_pasti.kulakan_utang));
    setText('repSaldoLaci', formatRupiah(d.saldo_kantong_pasti.laci));
    setText('repSaldoKasIbu', formatRupiah(d.saldo_kantong_pasti.kas_ibu));
    setText('repSaldoQris', formatRupiah(d.saldo_kantong_pasti.qris));
    setText('repSisaUtang', formatRupiah(d.saldo_kantong_pasti.sisa_utang_supplier));
    setText('repSisaKasbon', formatRupiah(d.saldo_kantong_pasti.sisa_kasbon_pembeli));

    // Angka PERKIRAAN
    setText('ketMetodeMargin', d.margin_info.keterangan);
    setText('repMarginPersen', `${d.margin_info.margin_persen.toFixed(1)}%`);
    setText('repHppPerkiraan', formatRupiah(d.perkiraan_laba.hpp_perkiraan));
    setText('repLabaKotor', formatRupiah(d.perkiraan_laba.laba_kotor_perkiraan));
    setText('repLabaBersih', formatRupiah(d.perkiraan_laba.laba_bersih_perkiraan));
    setText('repPriveTerpisah', formatRupiah(d.perkiraan_laba.prive));
    setText('repNilaiBarang', formatRupiah(d.perkiraan_nilai_barang));

    renderChart(d.rincian_harian);

    const tbody = document.getElementById('tbodyRincianHarian') as HTMLTableSectionElement;
    tbody.innerHTML = d.rincian_harian
      .map((r) => {
        let statusBadge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">Lengkap</span>`;
        if (r.status_hari === 'BELUM_LENGKAP') {
          statusBadge = `<a href="/tutup-hari.html?tanggal=${r.tanggal}" class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 hover:underline">Belum lengkap</a>`;
        } else if (r.status_hari === 'DATA_LAMA') {
          statusBadge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-700">Data lama</span>`;
        }
        return `
          <tr class="hover:bg-slate-50">
            <td class="py-2.5 px-3 font-semibold whitespace-nowrap">
              <a href="/tutup-hari.html?tanggal=${r.tanggal}" class="text-emerald-800 hover:underline">${formatTanggalSingkat(r.tanggal)}</a>
            </td>
            <td class="py-2.5 px-3">${statusBadge}${r.ada_peringatan ? ' <span title="Penjualan negatif">⚠️</span>' : ''}</td>
            <td class="py-2.5 px-3 text-right font-semibold">${r.penjualan_tunai !== null ? formatRupiah(r.penjualan_tunai) : '<span class="text-slate-400">-</span>'}</td>
            <td class="py-2.5 px-3 text-right">${formatRupiah(r.qris_masuk)}</td>
            <td class="py-2.5 px-3 text-right font-extrabold text-slate-900">${r.penjualan_total !== null ? formatRupiah(r.penjualan_total) : '<span class="text-slate-400">-</span>'}</td>
            <td class="py-2.5 px-3 text-right">${r.setoran_malam !== null ? formatRupiah(r.setoran_malam) : '-'}</td>
            <td class="py-2.5 px-3 text-right">${formatRupiah(r.keluar_kulakan_tunai + r.kulakan_utang)}</td>
            <td class="py-2.5 px-3 text-right text-purple-700">${formatRupiah(r.keluar_prive)}</td>
          </tr>
        `;
      })
      .join('');
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat laporan.', 'error');
  }
}

modePeriode.addEventListener('change', updateFilterVisibility);
document.getElementById('btnMuatLaporan')?.addEventListener('click', loadLaporan);

document.getElementById('btnEksporCsv')?.addEventListener('click', () => {
  const qs = buildQueryParams();
  qs.set('format', 'csv');
  window.location.href = `/api/laporan/ekspor?${qs.toString()}`;
});

document.getElementById('btnEksporExcel')?.addEventListener('click', () => {
  const qs = buildQueryParams();
  qs.set('format', 'xlsx');
  window.location.href = `/api/laporan/ekspor?${qs.toString()}`;
});

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await initProtectedPage('laporan');
    const today = getTodayWib();
    inputTanggalAcuan.value = today;
    inputBulanAcuan.value = today.slice(0, 7);
    inputDari.value = today;
    inputSampai.value = today;
    updateFilterVisibility();
    await loadLaporan();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat halaman.', 'error');
  }
});
