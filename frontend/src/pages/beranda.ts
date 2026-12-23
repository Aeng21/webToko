import { apiGet } from '../lib/api.ts';
import { initProtectedPage, showToast } from '../lib/layout.ts';
import { escapeHtml, formatRupiah, formatTanggalId, formatTanggalSingkat } from '../lib/format.ts';

interface UtangJatuhTempoItem {
  id: number;
  tanggal: string;
  jumlah: number;
  jatuh_tempo: string;
  catatan: string | null;
  supplier_id: number;
  supplier_nama: string;
  sisa_utang_supplier: number;
  sudah_lewat: boolean;
}

interface RingkasanBeranda {
  hari_ini: string;
  tutup_hari_ini: {
    status: 'TERBUKA' | 'DITUTUP';
    setoran_malam: number;
  } | null;
  jumlah_kejadian_hari_ini: number;
  keluar_hari_ini: number;
  hitungan_hari_ini: {
    penjualan_total: number;
    ada_peringatan: boolean;
  } | null;
  hari_belum_ditutup: string[];
  utang_jatuh_tempo: UtangJatuhTempoItem[];
}

async function loadBeranda() {
  try {
    await initProtectedPage('beranda');
    const res = await apiGet<RingkasanBeranda>('/api/beranda');
    const d = res.data!;

    (document.getElementById('labelTanggalHariIni') as HTMLElement).textContent =
      formatTanggalId(d.hari_ini, true);

    const statusEl = document.getElementById('statusHariIniTeks') as HTMLElement;
    if (!d.tutup_hari_ini) {
      statusEl.textContent = 'Hari ini belum Tutup Hari. Malam nanti jangan lupa catat setoran ya.';
    } else if (d.tutup_hari_ini.status === 'DITUTUP') {
      statusEl.textContent = '✓ Hari ini sudah Tutup Hari.';
    } else {
      statusEl.textContent = 'Catatan hari ini masih terbuka (belum ditutup).';
    }

    (document.getElementById('statPenjualan') as HTMLElement).textContent =
      d.hitungan_hari_ini ? formatRupiah(d.hitungan_hari_ini.penjualan_total) : 'Belum tutup';
    (document.getElementById('statSetoran') as HTMLElement).textContent =
      d.tutup_hari_ini ? formatRupiah(d.tutup_hari_ini.setoran_malam) : '-';
    (document.getElementById('statKejadian') as HTMLElement).textContent =
      `${d.jumlah_kejadian_hari_ini} catatan`;
    (document.getElementById('statKeluar') as HTMLElement).textContent =
      formatRupiah(d.keluar_hari_ini);

    // Utang jatuh tempo 7 hari
    const listUtang = document.getElementById('listUtangJatuhTempo') as HTMLElement;
    if (d.utang_jatuh_tempo.length === 0) {
      listUtang.innerHTML = `<p class="text-slate-500 text-sm">Tidak ada utang supplier yang jatuh tempo dalam 7 hari ke depan. 👍</p>`;
    } else {
      listUtang.innerHTML = d.utang_jatuh_tempo
        .map((u) => {
          const badge = u.sudah_lewat
            ? `<span class="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800">Lewat Jatuh Tempo</span>`
            : `<span class="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">Jatuh tempo ${formatTanggalSingkat(u.jatuh_tempo)}</span>`;
          return `
            <a href="/supplier.html?id=${u.supplier_id}" class="block rounded-xl border ${u.sudah_lewat ? 'border-rose-200 bg-rose-50/50' : 'border-amber-200 bg-amber-50/40'} p-3.5 hover:shadow-sm transition">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p class="font-bold text-slate-900">${escapeHtml(u.supplier_nama)}</p>
                  <p class="text-xs text-slate-600">Nota ${formatTanggalSingkat(u.tanggal)} • Total sisa utang: <strong>${formatRupiah(u.sisa_utang_supplier)}</strong></p>
                </div>
                <div class="text-right">
                  <p class="font-extrabold text-slate-900">${formatRupiah(u.jumlah)}</p>
                  ${badge}
                </div>
              </div>
            </a>
          `;
        })
        .join('');
    }

    // Hari belum ditutup
    const listBelum = document.getElementById('listHariBelumTutup') as HTMLElement;
    if (d.hari_belum_ditutup.length === 0) {
      listBelum.innerHTML = `<p class="text-emerald-700 font-medium text-sm">Semua hari sudah ditutup lengkap! ✓</p>`;
    } else {
      listBelum.innerHTML = d.hari_belum_ditutup
        .map(
          (tgl) => `
            <a href="/tutup-hari.html?tanggal=${tgl}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold text-xs transition">
              <span>⚠️</span>
              <span>${formatTanggalSingkat(tgl)}</span>
            </a>
          `
        )
        .join('');
    }
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat beranda.', 'error');
  }
}

document.addEventListener('DOMContentLoaded', loadBeranda);
