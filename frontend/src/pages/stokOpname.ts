import { apiDelete, apiGet, apiPost } from '../lib/api.ts';
import { initProtectedPage, showToast } from '../lib/layout.ts';
import {
  escapeHtml,
  formatRupiah,
  formatTanggalSingkat,
  getTodayWib,
  parseRupiah,
} from '../lib/format.ts';
import { initAllRupiahInputs } from '../lib/rupiahInput.ts';

interface StokOpnameResponse {
  perkiraan: {
    nilai_opname_terakhir: number;
    tanggal_opname_terakhir: string | null;
    total_kulakan_sejak_opname: number;
    total_hpp_perkiraan_sejak_opname: number;
    perkiraan_nilai_barang: number;
  };
  riwayat: Array<{
    id: number;
    tanggal: string;
    nilai_aktual: number;
    nilai_perkiraan_saat_itu: number | null;
    selisih: number | null;
    catatan: string | null;
    dibuat_oleh_nama?: string;
  }>;
}

const formOpname = document.getElementById('formOpname') as HTMLFormElement;
const opTanggal = document.getElementById('opTanggal') as HTMLInputElement;
const opNilaiAktual = document.getElementById('opNilaiAktual') as HTMLInputElement;
const opCatatan = document.getElementById('opCatatan') as HTMLInputElement;
const listOpnameEl = document.getElementById('listOpname') as HTMLDivElement;

async function loadStokOpname() {
  try {
    const res = await apiGet<StokOpnameResponse>('/api/stok-opname');
    const d = res.data!;

    (document.getElementById('stOpnameTerakhir') as HTMLElement).textContent = formatRupiah(d.perkiraan.nilai_opname_terakhir);
    (document.getElementById('stTanggalOpname') as HTMLElement).textContent = d.perkiraan.tanggal_opname_terakhir
      ? `Tanggal ${formatTanggalSingkat(d.perkiraan.tanggal_opname_terakhir)}`
      : 'Belum pernah opname';
    (document.getElementById('stKulakanSejak') as HTMLElement).textContent = formatRupiah(d.perkiraan.total_kulakan_sejak_opname);
    (document.getElementById('stHppSejak') as HTMLElement).textContent = formatRupiah(d.perkiraan.total_hpp_perkiraan_sejak_opname);
    (document.getElementById('stPerkiraanNilai') as HTMLElement).textContent = formatRupiah(d.perkiraan.perkiraan_nilai_barang);

    if (d.riwayat.length === 0) {
      listOpnameEl.innerHTML = `<p class="text-center py-6 text-sm text-slate-400">Belum ada riwayat stok opname.</p>`;
      return;
    }

    listOpnameEl.innerHTML = d.riwayat
      .map((item) => {
        let selisihHtml = `<span class="text-xs text-slate-400">Opname awal (belum ada pembanding)</span>`;
        if (item.nilai_perkiraan_saat_itu !== null && item.selisih !== null) {
          const warna = item.selisih >= 0 ? 'text-emerald-700' : 'text-rose-700';
          const tanda = item.selisih > 0 ? '+' : '';
          selisihHtml = `
            <p class="text-xs text-slate-600">
              Perkiraan saat itu: <strong>${formatRupiah(item.nilai_perkiraan_saat_itu)}</strong> •
              Selisih: <strong class="${warna}">${tanda}${formatRupiah(item.selisih)}</strong>
            </p>
          `;
        }
        return `
          <div class="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="space-y-1">
              <p class="font-bold text-slate-900">${formatTanggalSingkat(item.tanggal)} <span class="text-xs font-normal text-slate-500">• dicatat oleh ${escapeHtml(item.dibuat_oleh_nama || '-')}</span></p>
              ${selisihHtml}
              ${item.catatan ? `<p class="text-xs text-slate-500">${escapeHtml(item.catatan)}</p>` : ''}
            </div>
            <div class="flex items-center justify-between sm:justify-end gap-3 shrink-0">
              <div class="text-right">
                <p class="text-[11px] text-slate-500">Hasil Hitung Fisik</p>
                <p class="text-lg font-extrabold text-slate-900">${formatRupiah(item.nilai_aktual)}</p>
              </div>
              <button type="button" data-del="${item.id}" class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold">Hapus</button>
            </div>
          </div>
        `;
      })
      .join('');

    listOpnameEl.querySelectorAll<HTMLButtonElement>('[data-del]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        if (!confirm('Hapus catatan stok opname ini?')) return;
        await apiDelete(`/api/stok-opname/${btn.dataset.del}`);
        showToast('Data stok opname dihapus.');
        await loadStokOpname();
      })
    );
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat stok opname.', 'error');
  }
}

formOpname.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiPost('/api/stok-opname', {
      tanggal: opTanggal.value,
      nilai_aktual: parseRupiah(opNilaiAktual.value),
      catatan: opCatatan.value.trim() || null,
    });
    showToast('Stok opname berhasil disimpan!');
    opNilaiAktual.value = '';
    opCatatan.value = '';
    await loadStokOpname();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal menyimpan stok opname.', 'error');
  }
});

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await initProtectedPage('stok-opname');
    initAllRupiahInputs();
    opTanggal.value = getTodayWib();
    await loadStokOpname();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat halaman.', 'error');
  }
});
