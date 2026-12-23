import { apiPost } from '../lib/api.ts';
import { initProtectedPage, showToast } from '../lib/layout.ts';
import { escapeHtml } from '../lib/format.ts';

interface PreviewResponse {
  headers: string[];
  sample_rows: Record<string, string>[];
  total_baris: number;
}

const formPreviewQris = document.getElementById('formPreviewQris') as HTMLFormElement;
const fileQris = document.getElementById('fileQris') as HTMLInputElement;
const panelMapping = document.getElementById('panelMapping') as HTMLDivElement;
const infoTotalBaris = document.getElementById('infoTotalBaris') as HTMLElement;
const formExecuteQris = document.getElementById('formExecuteQris') as HTMLFormElement;
const colTanggal = document.getElementById('colTanggal') as HTMLSelectElement;
const colJumlah = document.getElementById('colJumlah') as HTMLSelectElement;
const colCatatan = document.getElementById('colCatatan') as HTMLSelectElement;
const colRef = document.getElementById('colRef') as HTMLSelectElement;
const previewHead = document.getElementById('previewHead') as HTMLTableSectionElement;
const previewBody = document.getElementById('previewBody') as HTMLTableSectionElement;
const hasilImporQris = document.getElementById('hasilImporQris') as HTMLDivElement;

function autoSelectColumn(select: HTMLSelectElement, headers: string[], keywords: string[]) {
  for (const h of headers) {
    const low = h.toLowerCase();
    if (keywords.some((k) => low.includes(k))) {
      select.value = h;
      return;
    }
  }
}

formPreviewQris.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!fileQris.files?.[0]) return;

  const fd = new FormData();
  fd.append('file', fileQris.files[0]);

  try {
    const res = await apiPost<PreviewResponse>('/api/impor-qris/preview', fd);
    const { headers, sample_rows, total_baris } = res.data!;

    infoTotalBaris.textContent = `Total ${total_baris} baris ditemukan`;

    const requiredOpts = headers.map((h) => `<option value="${escapeHtml(h)}">${escapeHtml(h)}</option>`).join('');
    const optionalOpts = `<option value="">-- Tidak dipakai --</option>` + requiredOpts;

    colTanggal.innerHTML = requiredOpts;
    colJumlah.innerHTML = requiredOpts;
    colCatatan.innerHTML = optionalOpts;
    colRef.innerHTML = optionalOpts;

    autoSelectColumn(colTanggal, headers, ['tanggal', 'date', 'waktu', 'time', 'tgl']);
    autoSelectColumn(colJumlah, headers, ['jumlah', 'amount', 'nominal', 'total', 'nilai', 'gross']);
    autoSelectColumn(colCatatan, headers, ['catatan', 'keterangan', 'note', 'desc', 'merchant', 'customer']);
    autoSelectColumn(colRef, headers, ['ref', 'id', 'rrn', 'order', 'invoice']);

    previewHead.innerHTML = `<tr>${headers.map((h) => `<th class="py-2 px-3 font-bold">${escapeHtml(h)}</th>`).join('')}</tr>`;
    previewBody.innerHTML = sample_rows
      .map(
        (r) =>
          `<tr>${headers.map((h) => `<td class="py-2 px-3 whitespace-nowrap">${escapeHtml(r[h] || '')}</td>`).join('')}</tr>`
      )
      .join('');

    panelMapping.classList.remove('hidden');
    hasilImporQris.classList.add('hidden');
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal membaca CSV.', 'error');
  }
});

formExecuteQris.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!fileQris.files?.[0]) {
    showToast('Pilih ulang file CSV.', 'error');
    return;
  }

  const fd = new FormData();
  fd.append('file', fileQris.files[0]);
  fd.append('col_tanggal', colTanggal.value);
  fd.append('col_jumlah', colJumlah.value);
  if (colCatatan.value) fd.append('col_catatan', colCatatan.value);
  if (colRef.value) fd.append('col_ref', colRef.value);

  try {
    const res = await apiPost<{ berhasil: number; duplikat: number; gagal: string[] }>('/api/impor-qris/execute', fd);
    const d = res.data!;
    showToast(res.message || 'Impor QRIS selesai!');

    hasilImporQris.className = 'rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 space-y-1';
    hasilImporQris.innerHTML = `
      <p class="font-bold">✓ ${escapeHtml(res.message || 'Impor selesai')}</p>
      ${d.gagal.length > 0 ? `<p class="text-xs text-rose-700 mt-1">Detail baris gagal: ${d.gagal.slice(0, 8).map(escapeHtml).join(' | ')}</p>` : ''}
    `;
    hasilImporQris.classList.remove('hidden');
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal mengimpor QRIS.', 'error');
  }
});

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await initProtectedPage('impor-qris');
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat halaman.', 'error');
  }
});
