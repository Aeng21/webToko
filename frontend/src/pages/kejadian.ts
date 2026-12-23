import { apiDelete, apiGet, apiPost, apiPut } from '../lib/api.ts';
import { initProtectedPage, showToast } from '../lib/layout.ts';
import {
  escapeHtml,
  formatAngka,
  formatRupiah,
  formatTanggalSingkat,
  getTodayWib,
  parseRupiah,
} from '../lib/format.ts';
import { bindRupiahInput, initAllRupiahInputs } from '../lib/rupiahInput.ts';
import {
  AturanKejadian,
  JenisKejadian,
  LABEL_JENIS_SINGKAT,
  LABEL_KANTONG,
  WARNA_BADGE_JENIS,
} from '../lib/constants.ts';

interface BarangSimple {
  id: number;
  nama: string;
  satuan: string;
  harga_modal: number;
}

interface KejadianItem {
  id: number;
  tanggal: string;
  jenis: JenisKejadian;
  jumlah: number;
  dari_kantong: string | null;
  ke_kantong: string | null;
  supplier_id: number | null;
  supplier_nama: string | null;
  pembeli_id: number | null;
  pembeli_nama: string | null;
  kategori: string | null;
  catatan: string | null;
  jatuh_tempo: string | null;
  foto_nota: string | null;
  rincian_barang?: Array<{
    barang_id: number;
    barang_nama?: string;
    jumlah: number;
    harga_satuan: number;
    subtotal: number;
  }>;
}

let aturanMap: Record<JenisKejadian, AturanKejadian>;
let kasbonAktif = true;
let barangList: BarangSimple[] = [];
let kejadianList: KejadianItem[] = [];

const formKejadian = document.getElementById('formKejadian') as HTMLFormElement;
const formTitle = document.getElementById('formTitle') as HTMLElement;
const btnResetForm = document.getElementById('btnResetForm') as HTMLButtonElement;
const kejadianIdInput = document.getElementById('kejadianId') as HTMLInputElement;
const tanggalInput = document.getElementById('tanggal') as HTMLInputElement;
const jenisSelect = document.getElementById('jenis') as HTMLSelectElement;
const dariKantongSelect = document.getElementById('dariKantong') as HTMLSelectElement;
const jumlahInput = document.getElementById('jumlah') as HTMLInputElement;
const supplierSelect = document.getElementById('supplierId') as HTMLSelectElement;
const pembeliSelect = document.getElementById('pembeliId') as HTMLSelectElement;
const jatuhTempoInput = document.getElementById('jatuhTempo') as HTMLInputElement;
const kategoriInput = document.getElementById('kategori') as HTMLInputElement;
const kategoriOptions = document.getElementById('kategoriOptions') as HTMLDataListElement;
const catatanInput = document.getElementById('catatan') as HTMLInputElement;
const fotoNotaInput = document.getElementById('fotoNota') as HTMLInputElement;
const deskripsiJenis = document.getElementById('deskripsiJenis') as HTMLElement;

const fieldSupplier = document.getElementById('fieldSupplier') as HTMLDivElement;
const fieldPembeli = document.getElementById('fieldPembeli') as HTMLDivElement;
const fieldJatuhTempo = document.getElementById('fieldJatuhTempo') as HTMLDivElement;
const fieldFotoNota = document.getElementById('fieldFotoNota') as HTMLDivElement;
const fieldRincianBarang = document.getElementById('fieldRincianBarang') as HTMLDivElement;
const containerRincianBarang = document.getElementById('containerRincianBarang') as HTMLDivElement;
const btnTambahBarisBarang = document.getElementById('btnTambahBarisBarang') as HTMLButtonElement;

const filterDari = document.getElementById('filterDari') as HTMLInputElement;
const filterSampai = document.getElementById('filterSampai') as HTMLInputElement;
const filterJenis = document.getElementById('filterJenis') as HTMLSelectElement;
const btnTerapkanFilter = document.getElementById('btnTerapkanFilter') as HTMLButtonElement;
const listKejadianEl = document.getElementById('listKejadian') as HTMLDivElement;

async function loadMasters() {
  try {
    const res = await apiGet<Array<{ id: number; nama: string }>>('/api/supplier');
    supplierSelect.innerHTML =
      `<option value="">-- Pilih Supplier --</option>` +
      (res.data || []).map((s) => `<option value="${s.id}">${escapeHtml(s.nama)}</option>`).join('');
  } catch {
    supplierSelect.innerHTML = `<option value="">-- Belum ada supplier --</option>`;
  }

  try {
    const res = await apiGet<Array<{ id: number; nama: string }>>('/api/kasbon/pembeli');
    pembeliSelect.innerHTML =
      `<option value="">-- Pilih Pembeli --</option>` +
      (res.data || []).map((p) => `<option value="${p.id}">${escapeHtml(p.nama)}</option>`).join('');
  } catch {
    pembeliSelect.innerHTML = `<option value="">-- Belum ada pembeli --</option>`;
  }

  try {
    const res = await apiGet<BarangSimple[]>('/api/barang');
    barangList = res.data || [];
  } catch {
    barangList = [];
  }
}

function populateDropdowns() {
  const manualList = Object.values(aturanMap)
    .filter((a) => a.tampilDiFormManual)
    .filter((a) => kasbonAktif || (a.jenis !== 'KASBON_BARU' && a.jenis !== 'PELUNASAN_KASBON'));

  jenisSelect.innerHTML = manualList
    .map((a) => `<option value="${a.jenis}">${escapeHtml(a.label)}</option>`)
    .join('');

  filterJenis.innerHTML =
    `<option value="">Semua Jenis</option>` +
    manualList.map((a) => `<option value="${a.jenis}">${escapeHtml(LABEL_JENIS_SINGKAT[a.jenis])}</option>`).join('');

  updateFieldVisibility();
}

function updateFieldVisibility(selectedDari?: string) {
  const aturan = aturanMap[jenisSelect.value as JenisKejadian];
  if (!aturan) return;

  deskripsiJenis.textContent = aturan.deskripsi;
  dariKantongSelect.innerHTML = aturan.dariOptions
    .map((k) => `<option value="${k}">${escapeHtml(LABEL_KANTONG[k])}</option>`)
    .join('');
  if (selectedDari && aturan.dariOptions.includes(selectedDari as never)) {
    dariKantongSelect.value = selectedDari;
  }

  fieldSupplier.classList.toggle('hidden', aturan.perluSupplier === 'tidak');
  supplierSelect.required = aturan.perluSupplier === 'wajib';

  fieldPembeli.classList.toggle('hidden', aturan.perluPembeli === 'tidak');
  pembeliSelect.required = aturan.perluPembeli === 'wajib';

  fieldJatuhTempo.classList.toggle('hidden', !aturan.perluJatuhTempo);
  fieldFotoNota.classList.toggle('hidden', !aturan.bisaFotoNota);
  fieldRincianBarang.classList.toggle('hidden', !aturan.bisaRincianBarang);

  kategoriOptions.innerHTML = aturan.kategoriSaran
    .map((s) => `<option value="${escapeHtml(s)}"></option>`)
    .join('');
}

function addBarisBarang(initial?: { barang_id: number; jumlah: number; harga_satuan: number }) {
  const row = document.createElement('div');
  row.className = 'rincian-row grid grid-cols-12 gap-2 items-center bg-white p-2 rounded-lg border border-blue-100';

  const optionsHtml =
    `<option value="">-- Pilih Barang --</option>` +
    barangList
      .map(
        (b) =>
          `<option value="${b.id}" data-modal="${b.harga_modal}" ${initial?.barang_id === b.id ? 'selected' : ''}>${escapeHtml(b.nama)} (${escapeHtml(b.satuan)})</option>`
      )
      .join('');

  row.innerHTML = `
    <select class="col-span-12 sm:col-span-5 h-10 px-2 rounded-lg border border-slate-300 text-xs bg-white row-barang">${optionsHtml}</select>
    <input type="number" step="0.01" min="0.01" placeholder="Qty" value="${initial?.jumlah ?? 1}" class="col-span-4 sm:col-span-2 h-10 px-2 rounded-lg border border-slate-300 text-xs font-semibold row-qty" />
    <input type="text" data-rupiah placeholder="Harga modal" value="${initial ? formatAngka(initial.harga_satuan) : ''}" class="col-span-6 sm:col-span-4 h-10 px-2 rounded-lg border border-slate-300 text-xs font-bold row-harga" />
    <button type="button" class="col-span-2 sm:col-span-1 h-10 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-sm row-remove">&times;</button>
  `;

  const selBarang = row.querySelector<HTMLSelectElement>('.row-barang')!;
  const inpHarga = row.querySelector<HTMLInputElement>('.row-harga')!;
  bindRupiahInput(inpHarga);

  selBarang.addEventListener('change', () => {
    const opt = selBarang.selectedOptions[0];
    const modal = opt?.dataset.modal;
    if (modal && !inpHarga.value) {
      inpHarga.value = formatAngka(Number(modal));
    }
  });

  row.querySelector('.row-remove')?.addEventListener('click', () => row.remove());
  containerRincianBarang.appendChild(row);
}

function collectRincianBarang() {
  const rows = containerRincianBarang.querySelectorAll<HTMLDivElement>('.rincian-row');
  const items: Array<{ barang_id: number; jumlah: number; harga_satuan: number }> = [];
  rows.forEach((row) => {
    const barangId = Number(row.querySelector<HTMLSelectElement>('.row-barang')?.value);
    const qty = Number(row.querySelector<HTMLInputElement>('.row-qty')?.value);
    const harga = parseRupiah(row.querySelector<HTMLInputElement>('.row-harga')?.value || '0');
    if (barangId > 0 && qty > 0 && harga >= 0) {
      items.push({ barang_id: barangId, jumlah: qty, harga_satuan: harga });
    }
  });
  return items;
}

function resetForm() {
  kejadianIdInput.value = '';
  formTitle.textContent = '📝 Catat Kejadian Baru';
  btnResetForm.classList.add('hidden');
  formKejadian.reset();
  tanggalInput.value = getTodayWib();
  containerRincianBarang.innerHTML = '';
  updateFieldVisibility();
}

function startEdit(item: KejadianItem) {
  kejadianIdInput.value = String(item.id);
  formTitle.textContent = `✏️ Ubah Kejadian #${item.id}`;
  btnResetForm.classList.remove('hidden');
  tanggalInput.value = item.tanggal;
  jenisSelect.value = item.jenis;
  updateFieldVisibility(item.dari_kantong || undefined);
  jumlahInput.value = formatAngka(item.jumlah);
  supplierSelect.value = item.supplier_id ? String(item.supplier_id) : '';
  pembeliSelect.value = item.pembeli_id ? String(item.pembeli_id) : '';
  jatuhTempoInput.value = item.jatuh_tempo || '';
  kategoriInput.value = item.kategori || '';
  catatanInput.value = item.catatan || '';
  fotoNotaInput.value = '';

  containerRincianBarang.innerHTML = '';
  if (item.rincian_barang && item.rincian_barang.length > 0) {
    item.rincian_barang.forEach((r) => addBarisBarang(r));
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadKejadian() {
  const qs = new URLSearchParams();
  if (filterDari.value) qs.set('dari', filterDari.value);
  if (filterSampai.value) qs.set('sampai', filterSampai.value);
  if (filterJenis.value) qs.set('jenis', filterJenis.value);

  try {
    const res = await apiGet<KejadianItem[]>(`/api/kejadian?${qs.toString()}`);
    kejadianList = res.data || [];
    renderList();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat daftar kejadian.', 'error');
  }
}

function renderList() {
  if (kejadianList.length === 0) {
    listKejadianEl.innerHTML = `
      <div class="text-center py-8 text-sm text-slate-400 border border-dashed border-slate-200 rounded-xl">
        Belum ada data kejadian untuk filter ini.
      </div>
    `;
    return;
  }

  listKejadianEl.innerHTML = kejadianList
    .map((item) => {
      const badgeClass = WARNA_BADGE_JENIS[item.jenis] || 'bg-slate-100 text-slate-800';
      const dari = item.dari_kantong ? LABEL_KANTONG[item.dari_kantong as keyof typeof LABEL_KANTONG] || item.dari_kantong : '-';
      const ke = item.ke_kantong ? LABEL_KANTONG[item.ke_kantong as keyof typeof LABEL_KANTONG] || item.ke_kantong : '-';
      const info = [
        item.supplier_nama ? `Supplier: ${item.supplier_nama}` : '',
        item.pembeli_nama ? `Pembeli: ${item.pembeli_nama}` : '',
        item.kategori ? `Kategori: ${item.kategori}` : '',
        item.jatuh_tempo ? `Jatuh tempo: ${formatTanggalSingkat(item.jatuh_tempo)}` : '',
        item.catatan || '',
      ]
        .filter(Boolean)
        .join(' • ');

      const rincianHtml =
        item.rincian_barang && item.rincian_barang.length > 0
          ? `<p class="text-[11px] text-blue-700">Rincian: ${item.rincian_barang.map((r) => `${escapeHtml(r.barang_nama || '')} (${r.jumlah} × ${formatRupiah(r.harga_satuan)})`).join(', ')}</p>`
          : '';

      return `
        <div class="rounded-xl border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-bold text-slate-500">${formatTanggalSingkat(item.tanggal)}</span>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${badgeClass}">
                ${escapeHtml(LABEL_JENIS_SINGKAT[item.jenis] || item.jenis)}
              </span>
              <span class="text-xs text-slate-500">${escapeHtml(dari)} → ${escapeHtml(ke)}</span>
            </div>
            ${info ? `<p class="text-xs text-slate-600">${escapeHtml(info)}</p>` : ''}
            ${rincianHtml}
            ${item.foto_nota ? `<a href="/uploads/nota/${encodeURIComponent(item.foto_nota)}" target="_blank" class="inline-block text-xs font-semibold text-emerald-700 hover:underline">📎 Lihat foto nota</a>` : ''}
          </div>
          <div class="flex items-center justify-between sm:justify-end gap-3 shrink-0">
            <p class="font-extrabold text-base text-slate-900">${formatRupiah(item.jumlah)}</p>
            <div class="flex gap-1.5">
              <button type="button" data-edit="${item.id}" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Ubah</button>
              <button type="button" data-delete="${item.id}" class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold">Hapus</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  listKejadianEl.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = kejadianList.find((i) => i.id === Number(btn.dataset.edit));
      if (found) startEdit(found);
    });
  });

  listKejadianEl.querySelectorAll<HTMLButtonElement>('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.delete);
      if (!confirm('Yakin ingin menghapus kejadian ini?')) return;
      try {
        await apiDelete(`/api/kejadian/${id}`);
        showToast('Kejadian berhasil dihapus.');
        await loadKejadian();
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal menghapus.', 'error');
      }
    });
  });
}

jenisSelect.addEventListener('change', () => updateFieldVisibility());
btnResetForm.addEventListener('click', resetForm);
btnTambahBarisBarang.addEventListener('click', () => addBarisBarang());
btnTerapkanFilter.addEventListener('click', loadKejadian);

formKejadian.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData();
  fd.append('tanggal', tanggalInput.value);
  fd.append('jenis', jenisSelect.value);
  fd.append('dari_kantong', dariKantongSelect.value);
  fd.append('jumlah', String(parseRupiah(jumlahInput.value)));
  if (supplierSelect.value) fd.append('supplier_id', supplierSelect.value);
  if (pembeliSelect.value) fd.append('pembeli_id', pembeliSelect.value);
  if (jatuhTempoInput.value) fd.append('jatuh_tempo', jatuhTempoInput.value);
  if (kategoriInput.value.trim()) fd.append('kategori', kategoriInput.value.trim());
  if (catatanInput.value.trim()) fd.append('catatan', catatanInput.value.trim());
  if (fotoNotaInput.files && fotoNotaInput.files[0]) {
    fd.append('foto_nota', fotoNotaInput.files[0]);
  }
  const rincian = collectRincianBarang();
  if (rincian.length > 0) {
    fd.append('rincian_barang', JSON.stringify(rincian));
  }

  try {
    if (kejadianIdInput.value) {
      await apiPut(`/api/kejadian/${kejadianIdInput.value}`, fd);
      showToast('Kejadian berhasil diperbarui.');
    } else {
      await apiPost('/api/kejadian', fd);
      showToast('Kejadian berhasil dicatat.');
    }
    resetForm();
    await loadKejadian();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal menyimpan kejadian.', 'error');
  }
});

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const ctx = await initProtectedPage('kejadian');
    kasbonAktif = ctx.pengaturan.fitur_kasbon_aktif;
    initAllRupiahInputs();

    const today = getTodayWib();
    tanggalInput.value = today;

    const [aturanRes] = await Promise.all([
      apiGet<Record<JenisKejadian, AturanKejadian>>('/api/kejadian/aturan'),
      loadMasters(),
    ]);
    aturanMap = aturanRes.data!;
    populateDropdowns();
    await loadKejadian();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat halaman.', 'error');
  }
});
