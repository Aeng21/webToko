import { apiDelete, apiGet, apiPost, apiPut } from '../lib/api.ts';
import { initProtectedPage, showToast } from '../lib/layout.ts';
import { escapeHtml, formatAngka, formatRupiah, parseRupiah } from '../lib/format.ts';
import { initAllRupiahInputs } from '../lib/rupiahInput.ts';

interface BarangItem {
  id: number;
  nama: string;
  kategori: string;
  satuan: string;
  harga_modal: number;
  harga_jual: number;
  margin_persen: number;
}

interface RiwayatHargaItem {
  id: number;
  harga_modal_lama: number;
  harga_modal_baru: number;
  harga_jual_lama: number;
  harga_jual_baru: number;
  diubah_oleh_nama?: string;
  diubah_pada: string;
}

let barangList: BarangItem[] = [];

const panelImporCsv = document.getElementById('panelImporCsv') as HTMLElement;
const formImporCsv = document.getElementById('formImporCsv') as HTMLFormElement;
const fileCsvBarang = document.getElementById('fileCsvBarang') as HTMLInputElement;
const hasilImporCsv = document.getElementById('hasilImporCsv') as HTMLDivElement;

const formBarang = document.getElementById('formBarang') as HTMLFormElement;
const formBarangTitle = document.getElementById('formBarangTitle') as HTMLElement;
const btnBatalBarang = document.getElementById('btnBatalBarang') as HTMLButtonElement;
const barangIdInput = document.getElementById('barangId') as HTMLInputElement;
const brgNama = document.getElementById('brgNama') as HTMLInputElement;
const brgKategori = document.getElementById('brgKategori') as HTMLInputElement;
const listKategoriBarang = document.getElementById('listKategoriBarang') as HTMLDataListElement;
const brgSatuan = document.getElementById('brgSatuan') as HTMLInputElement;
const brgModal = document.getElementById('brgModal') as HTMLInputElement;
const brgJual = document.getElementById('brgJual') as HTMLInputElement;
const previewMargin = document.getElementById('previewMargin') as HTMLElement;

const cariBarang = document.getElementById('cariBarang') as HTMLInputElement;
const filterKategori = document.getElementById('filterKategori') as HTMLSelectElement;
const tbodyBarang = document.getElementById('tbodyBarang') as HTMLTableSectionElement;

const modalRiwayatHarga = document.getElementById('modalRiwayatHarga') as HTMLDivElement;
const modalRiwayatHargaTitle = document.getElementById('modalRiwayatHargaTitle') as HTMLElement;
const modalRiwayatHargaBody = document.getElementById('modalRiwayatHargaBody') as HTMLDivElement;

function updatePreviewMargin() {
  const m = parseRupiah(brgModal.value);
  const j = parseRupiah(brgJual.value);
  if (j > 0) {
    const pct = (((j - m) / j) * 100).toFixed(1);
    previewMargin.textContent = `Perkiraan margin: ${pct}% (untung ${formatRupiah(j - m)} per satuan)`;
  } else {
    previewMargin.textContent = 'Perkiraan margin: -';
  }
}

function resetForm() {
  barangIdInput.value = '';
  formBarangTitle.textContent = '+ Tambah Barang Baru';
  btnBatalBarang.classList.add('hidden');
  formBarang.reset();
  updatePreviewMargin();
}

async function loadKategori() {
  const res = await apiGet<string[]>('/api/barang/kategori');
  const cats = res.data || [];
  listKategoriBarang.innerHTML = cats.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('');
  const selected = filterKategori.value;
  filterKategori.innerHTML =
    `<option value="">Semua Kategori</option>` +
    cats.map((c) => `<option value="${escapeHtml(c)}" ${c === selected ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');
}

async function loadBarang() {
  const qs = new URLSearchParams();
  if (cariBarang.value.trim()) qs.set('cari', cariBarang.value.trim());
  if (filterKategori.value) qs.set('kategori', filterKategori.value);
  const res = await apiGet<BarangItem[]>(`/api/barang?${qs.toString()}`);
  barangList = res.data || [];

  if (barangList.length === 0) {
    tbodyBarang.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-400">Belum ada barang.</td></tr>`;
    return;
  }

  tbodyBarang.innerHTML = barangList
    .map(
      (b) => `
        <tr class="hover:bg-slate-50">
          <td class="py-3 px-3">
            <p class="font-bold text-slate-900">${escapeHtml(b.nama)}</p>
            <p class="text-xs text-slate-500">Satuan: ${escapeHtml(b.satuan)}</p>
          </td>
          <td class="py-3 px-3"><span class="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-700 font-semibold">${escapeHtml(b.kategori)}</span></td>
          <td class="py-3 px-3 text-right font-medium text-slate-700">${formatRupiah(b.harga_modal)}</td>
          <td class="py-3 px-3 text-right font-extrabold text-slate-900">${formatRupiah(b.harga_jual)}</td>
          <td class="py-3 px-3 text-right font-bold ${b.margin_persen >= 15 ? 'text-emerald-700' : 'text-amber-700'}">${b.margin_persen.toFixed(1)}%</td>
          <td class="py-3 px-3 text-right whitespace-nowrap space-x-1">
            <button type="button" data-riwayat="${b.id}" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Riwayat</button>
            <button type="button" data-edit="${b.id}" class="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold">Ubah</button>
            <button type="button" data-delete="${b.id}" class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold">Hapus</button>
          </td>
        </tr>
      `
    )
    .join('');

  tbodyBarang.querySelectorAll<HTMLButtonElement>('[data-riwayat]').forEach((btn) =>
    btn.addEventListener('click', () => openRiwayatHarga(Number(btn.dataset.riwayat)))
  );
  tbodyBarang.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const b = barangList.find((x) => x.id === Number(btn.dataset.edit));
      if (!b) return;
      barangIdInput.value = String(b.id);
      formBarangTitle.textContent = `✏️ Ubah Barang — ${b.nama}`;
      btnBatalBarang.classList.remove('hidden');
      brgNama.value = b.nama;
      brgKategori.value = b.kategori;
      brgSatuan.value = b.satuan;
      brgModal.value = formatAngka(b.harga_modal);
      brgJual.value = formatAngka(b.harga_jual);
      updatePreviewMargin();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    })
  );
  tbodyBarang.querySelectorAll<HTMLButtonElement>('[data-delete]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      if (!confirm('Hapus barang ini dari daftar aktif?')) return;
      await apiDelete(`/api/barang/${btn.dataset.delete}`);
      showToast('Barang dihapus.');
      await loadBarang();
    })
  );
}

async function openRiwayatHarga(id: number) {
  try {
    const res = await apiGet<{ barang: BarangItem; riwayat: RiwayatHargaItem[] }>(`/api/barang/${id}`);
    const { barang, riwayat } = res.data!;
    modalRiwayatHargaTitle.textContent = `Riwayat Harga — ${barang.nama}`;
    modalRiwayatHargaBody.innerHTML =
      riwayat.length === 0
        ? `<p class="text-slate-400 text-center py-6">Belum ada perubahan harga sejak barang ditambahkan.</p>`
        : riwayat
            .map(
              (r) => `
                <div class="rounded-xl border border-slate-200 p-3 space-y-1">
                  <div class="flex justify-between text-xs text-slate-500">
                    <span>${escapeHtml(r.diubah_pada)}</span>
                    <span>oleh ${escapeHtml(r.diubah_oleh_nama || '-')}</span>
                  </div>
                  <p class="text-xs">Modal: <span class="line-through text-slate-400">${formatRupiah(r.harga_modal_lama)}</span> → <strong>${formatRupiah(r.harga_modal_baru)}</strong></p>
                  <p class="text-xs">Jual: <span class="line-through text-slate-400">${formatRupiah(r.harga_jual_lama)}</span> → <strong class="text-emerald-700">${formatRupiah(r.harga_jual_baru)}</strong></p>
                </div>
              `
            )
            .join('');
    modalRiwayatHarga.classList.remove('hidden');
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat riwayat harga.', 'error');
  }
}

document.getElementById('btnToggleImporCsv')?.addEventListener('click', () => panelImporCsv.classList.toggle('hidden'));
document.getElementById('btnTutupRiwayatHarga')?.addEventListener('click', () => modalRiwayatHarga.classList.add('hidden'));
btnBatalBarang.addEventListener('click', resetForm);
brgModal.addEventListener('input', updatePreviewMargin);
brgJual.addEventListener('input', updatePreviewMargin);
cariBarang.addEventListener('input', loadBarang);
filterKategori.addEventListener('change', loadBarang);

formBarang.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    nama: brgNama.value.trim(),
    kategori: brgKategori.value.trim(),
    satuan: brgSatuan.value.trim(),
    harga_modal: parseRupiah(brgModal.value),
    harga_jual: parseRupiah(brgJual.value),
  };
  try {
    if (barangIdInput.value) {
      await apiPut(`/api/barang/${barangIdInput.value}`, payload);
      showToast('Barang diperbarui (jika harga berubah, otomatis masuk riwayat).');
    } else {
      await apiPost('/api/barang', payload);
      showToast('Barang berhasil ditambahkan.');
    }
    resetForm();
    await Promise.all([loadKategori(), loadBarang()]);
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal menyimpan barang.', 'error');
  }
});

formImporCsv.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!fileCsvBarang.files?.[0]) return;
  const fd = new FormData();
  fd.append('file', fileCsvBarang.files[0]);
  try {
    const res = await apiPost<{ ditambah: number; diperbarui: number; errors: string[] }>('/api/barang/impor-csv', fd);
    showToast(res.message || 'Impor CSV selesai!');
    const errs = res.data?.errors || [];
    hasilImporCsv.innerHTML =
      `<p class="font-bold text-emerald-800">${escapeHtml(res.message || '')}</p>` +
      (errs.length > 0 ? `<p class="text-rose-700 mt-1">Catatan error: ${errs.slice(0, 5).map(escapeHtml).join('; ')}</p>` : '');
    fileCsvBarang.value = '';
    await Promise.all([loadKategori(), loadBarang()]);
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal impor CSV.', 'error');
  }
});

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await initProtectedPage('barang');
    initAllRupiahInputs();
    await Promise.all([loadKategori(), loadBarang()]);
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat halaman.', 'error');
  }
});
