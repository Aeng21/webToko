import { apiDelete, apiGet, apiPost } from '../lib/api.ts';
import { initProtectedPage, showToast } from '../lib/layout.ts';
import {
  escapeHtml,
  formatRupiah,
  formatTanggalSingkat,
  getTodayWib,
  parseRupiah,
} from '../lib/format.ts';
import { bindRupiahInput } from '../lib/rupiahInput.ts';

interface DataLamaItem {
  id: number;
  tanggal: string;
  setoran_malam: number;
  catatan: string | null;
}

const tglMulaiBatch = document.getElementById('tglMulaiBatch') as HTMLInputElement;
const containerBaris = document.getElementById('containerBaris') as HTMLDivElement;
const formDataLama = document.getElementById('formDataLama') as HTMLFormElement;
const listDataLama = document.getElementById('listDataLama') as HTMLDivElement;

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function tambahBaris(defaultTanggal = '') {
  const row = document.createElement('div');
  row.className = 'dl-row grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200';
  row.innerHTML = `
    <input type="date" value="${defaultTanggal}" required class="col-span-12 sm:col-span-4 h-10 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold dl-tanggal" />
    <input type="text" data-rupiah placeholder="Setoran malam (Rp)" required class="col-span-10 sm:col-span-4 h-10 px-2.5 rounded-lg border border-slate-300 bg-white text-sm font-bold dl-setoran" />
    <input type="text" placeholder="Catatan opsional" class="col-span-10 sm:col-span-3 h-10 px-2.5 rounded-lg border border-slate-300 bg-white text-xs dl-catatan" />
    <button type="button" class="col-span-2 sm:col-span-1 h-10 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold dl-hapus">&times;</button>
  `;
  const inpSetoran = row.querySelector<HTMLInputElement>('.dl-setoran')!;
  bindRupiahInput(inpSetoran);
  row.querySelector('.dl-hapus')?.addEventListener('click', () => row.remove());
  containerBaris.appendChild(row);
}

function getLastRowDate(): string {
  const rows = containerBaris.querySelectorAll<HTMLInputElement>('.dl-tanggal');
  if (rows.length > 0 && rows[rows.length - 1].value) {
    return addDays(rows[rows.length - 1].value, 1);
  }
  return tglMulaiBatch.value || addDays(getTodayWib(), -30);
}

async function loadDataLama() {
  const res = await apiGet<DataLamaItem[]>('/api/data-lama');
  const items = res.data || [];
  if (items.length === 0) {
    listDataLama.innerHTML = `<p class="text-center py-6 text-sm text-slate-400">Belum ada data lama yang dimasukkan.</p>`;
    return;
  }

  listDataLama.innerHTML = items
    .map(
      (item) => `
        <div class="rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2">
              <p class="font-bold text-sm text-slate-900">${formatTanggalSingkat(item.tanggal)}</p>
              <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-700">Data lama</span>
            </div>
            <p class="text-xs text-slate-500">${escapeHtml(item.catatan || 'Data lama, tanpa rincian pengeluaran')}</p>
          </div>
          <div class="flex items-center gap-3">
            <div class="text-right">
              <p class="text-[10px] text-slate-400">Setoran Malam</p>
              <p class="font-extrabold text-sm text-slate-900">${formatRupiah(item.setoran_malam)}</p>
            </div>
            <button type="button" data-del="${item.id}" class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold">Hapus</button>
          </div>
        </div>
      `
    )
    .join('');

  listDataLama.querySelectorAll<HTMLButtonElement>('[data-del]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      if (!confirm('Hapus baris data lama ini?')) return;
      await apiDelete(`/api/data-lama/${btn.dataset.del}`);
      showToast('Data lama dihapus.');
      await loadDataLama();
    })
  );
}

document.getElementById('btnTambah1Baris')?.addEventListener('click', () => {
  tambahBaris(getLastRowDate());
});

document.getElementById('btnTambah5Baris')?.addEventListener('click', () => {
  let cursor = getLastRowDate();
  for (let i = 0; i < 5; i++) {
    tambahBaris(cursor);
    cursor = addDays(cursor, 1);
  }
});

formDataLama.addEventListener('submit', async (e) => {
  e.preventDefault();
  const rows: Array<{ tanggal: string; setoran_malam: number; catatan?: string }> = [];
  containerBaris.querySelectorAll<HTMLDivElement>('.dl-row').forEach((row) => {
    const tanggal = row.querySelector<HTMLInputElement>('.dl-tanggal')?.value || '';
    const setoran = parseRupiah(row.querySelector<HTMLInputElement>('.dl-setoran')?.value || '');
    const catatan = row.querySelector<HTMLInputElement>('.dl-catatan')?.value.trim() || '';
    if (tanggal) {
      rows.push({ tanggal, setoran_malam: setoran, catatan });
    }
  });
  if (rows.length === 0) {
    showToast('Tambahkan minimal 1 baris data lama.', 'error');
    return;
  }

  try {
    const res = await apiPost('/api/data-lama/batch', { rows });
    showToast(res.message || 'Data lama tersimpan!');
    containerBaris.innerHTML = '';
    tambahBaris(getLastRowDate());
    await loadDataLama();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal menyimpan data lama.', 'error');
  }
});

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await initProtectedPage('data-lama');
    const defaultStart = addDays(getTodayWib(), -30);
    tglMulaiBatch.value = defaultStart;
    for (let i = 0; i < 3; i++) {
      tambahBaris(addDays(defaultStart, i));
    }
    await loadDataLama();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat halaman.', 'error');
  }
});
