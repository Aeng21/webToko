import { apiDelete, apiGet, apiPost, apiPut } from '../lib/api.ts';
import { initProtectedPage, showToast } from '../lib/layout.ts';
import {
  escapeHtml,
  formatAngka,
  formatRupiah,
  formatTanggalId,
  getTodayWib,
  parseRupiah,
} from '../lib/format.ts';
import { initAllRupiahInputs } from '../lib/rupiahInput.ts';
import {
  AturanKejadian,
  JenisKejadian,
  LABEL_JENIS_SINGKAT,
  LABEL_KANTONG,
  WARNA_BADGE_JENIS,
} from '../lib/constants.ts';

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
}

interface TutupHariResponse {
  tanggal: string;
  tutup_hari: {
    id: number;
    tanggal: string;
    uang_dibawa_pagi: number;
    setoran_malam: number;
    receh_ditinggal: number;
    status: 'TERBUKA' | 'DITUTUP';
    is_data_lama: boolean;
    catatan: string | null;
  } | null;
  receh_ditinggal_kemarin: number;
  default_receh_ditinggal: number;
  kejadian_hari_ini: KejadianItem[];
  hitungan: {
    laci_awal: number;
    laci_akhir: number;
    keluar_dari_laci: number;
    uang_masuk_laci: number;
    pelunasan_kasbon_ke_laci: number;
    penjualan_tunai: number;
    qris_masuk: number;
    kasbon_baru: number;
    penjualan_total: number;
    retur_info: number;
    ada_peringatan: boolean;
    peringatan: string | null;
    rincian_langkah: Array<{
      label: string;
      rumus: string;
      nilai: number;
      keterangan: string;
    }>;
  };
}

let aturanMap: Record<JenisKejadian, AturanKejadian>;
let kasbonAktif = true;
let currentData: TutupHariResponse | null = null;
let supplierList: Array<{ id: number; nama: string }> = [];
let pembeliList: Array<{ id: number; nama: string }> = [];

const inputTanggal = document.getElementById('inputTanggal') as HTMLInputElement;
const bannerStatus = document.getElementById('bannerStatus') as HTMLDivElement;
const textRecehKemarin = document.getElementById('textRecehKemarin') as HTMLElement;
const uangDibawaPagi = document.getElementById('uangDibawaPagi') as HTMLInputElement;
const setoranMalam = document.getElementById('setoranMalam') as HTMLInputElement;
const recehDitinggal = document.getElementById('recehDitinggal') as HTMLInputElement;
const catatanTutupHari = document.getElementById('catatanTutupHari') as HTMLInputElement;
const formTutupHari = document.getElementById('formTutupHari') as HTMLFormElement;
const btnSimpanTerbuka = document.getElementById('btnSimpanTerbuka') as HTMLButtonElement;

const boxPeringatan = document.getElementById('boxPeringatan') as HTMLDivElement;
const textPeringatan = document.getElementById('textPeringatan') as HTMLElement;
const resPenjualanTunai = document.getElementById('resPenjualanTunai') as HTMLElement;
const resPenjualanTotal = document.getElementById('resPenjualanTotal') as HTMLElement;
const listRincianLangkah = document.getElementById('listRincianLangkah') as HTMLDivElement;

const btnToggleFormKejadian = document.getElementById('btnToggleFormKejadian') as HTMLButtonElement;
const btnBatalKejadian = document.getElementById('btnBatalKejadian') as HTMLButtonElement;
const formKejadianCepat = document.getElementById('formKejadianCepat') as HTMLFormElement;
const judulFormKejadian = document.getElementById('judulFormKejadian') as HTMLElement;
const editKejadianId = document.getElementById('editKejadianId') as HTMLInputElement;
const kjJenis = document.getElementById('kjJenis') as HTMLSelectElement;
const kjDeskripsi = document.getElementById('kjDeskripsi') as HTMLElement;
const kjDariKantong = document.getElementById('kjDariKantong') as HTMLSelectElement;
const kjJumlah = document.getElementById('kjJumlah') as HTMLInputElement;
const kjSupplier = document.getElementById('kjSupplier') as HTMLSelectElement;
const kjPembeli = document.getElementById('kjPembeli') as HTMLSelectElement;
const kjJatuhTempo = document.getElementById('kjJatuhTempo') as HTMLInputElement;
const kjKategori = document.getElementById('kjKategori') as HTMLInputElement;
const listKategoriSaran = document.getElementById('listKategoriSaran') as HTMLDataListElement;
const kjCatatan = document.getElementById('kjCatatan') as HTMLInputElement;
const kjFotoNota = document.getElementById('kjFotoNota') as HTMLInputElement;
const wrapSupplier = document.getElementById('wrapSupplier') as HTMLDivElement;
const wrapPembeli = document.getElementById('wrapPembeli') as HTMLDivElement;
const wrapJatuhTempo = document.getElementById('wrapJatuhTempo') as HTMLDivElement;
const wrapFotoNota = document.getElementById('wrapFotoNota') as HTMLDivElement;
const listKejadianHariIni = document.getElementById('listKejadianHariIni') as HTMLDivElement;

function shiftDate(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

async function loadOptionalMasters() {
  try {
    const res = await apiGet<Array<{ id: number; nama: string }>>('/api/supplier');
    supplierList = res.data || [];
  } catch {
    supplierList = [];
  }
  try {
    const res = await apiGet<Array<{ id: number; nama: string }>>('/api/kasbon/pembeli');
    pembeliList = res.data || [];
  } catch {
    pembeliList = [];
  }

  kjSupplier.innerHTML = `<option value="">-- Pilih Supplier --</option>` +
    supplierList.map((s) => `<option value="${s.id}">${escapeHtml(s.nama)}</option>`).join('');
  kjPembeli.innerHTML = `<option value="">-- Pilih Pembeli --</option>` +
    pembeliList.map((p) => `<option value="${p.id}">${escapeHtml(p.nama)}</option>`).join('');
}

function populateJenisDropdown() {
  const options = Object.values(aturanMap)
    .filter((a) => a.tampilDiFormManual)
    .filter((a) => kasbonAktif || (a.jenis !== 'KASBON_BARU' && a.jenis !== 'PELUNASAN_KASBON'));

  kjJenis.innerHTML = options
    .map((a) => `<option value="${a.jenis}">${escapeHtml(a.label)}</option>`)
    .join('');
  updateFormFieldsByJenis();
}

function updateFormFieldsByJenis(selectedDari?: string) {
  const aturan = aturanMap[kjJenis.value as JenisKejadian];
  if (!aturan) return;

  kjDeskripsi.textContent = aturan.deskripsi;
  kjDariKantong.innerHTML = aturan.dariOptions
    .map((k) => `<option value="${k}">${escapeHtml(LABEL_KANTONG[k])}</option>`)
    .join('');
  if (selectedDari && aturan.dariOptions.includes(selectedDari as never)) {
    kjDariKantong.value = selectedDari;
  }

  wrapSupplier.classList.toggle('hidden', aturan.perluSupplier === 'tidak');
  kjSupplier.required = aturan.perluSupplier === 'wajib';

  wrapPembeli.classList.toggle('hidden', aturan.perluPembeli === 'tidak');
  kjPembeli.required = aturan.perluPembeli === 'wajib';

  wrapJatuhTempo.classList.toggle('hidden', !aturan.perluJatuhTempo);
  wrapFotoNota.classList.toggle('hidden', !aturan.bisaFotoNota);

  listKategoriSaran.innerHTML = aturan.kategoriSaran
    .map((k) => `<option value="${escapeHtml(k)}"></option>`)
    .join('');
}

function renderHitungan(h: TutupHariResponse['hitungan']) {
  resPenjualanTunai.textContent = formatRupiah(h.penjualan_tunai);
  resPenjualanTotal.textContent = formatRupiah(h.penjualan_total);

  if (h.ada_peringatan && h.peringatan) {
    boxPeringatan.classList.remove('hidden');
    textPeringatan.textContent = h.peringatan;
  } else {
    boxPeringatan.classList.add('hidden');
  }

  listRincianLangkah.innerHTML = h.rincian_langkah
    .map(
      (step, idx) => `
        <div class="p-3.5 ${idx === h.rincian_langkah.length - 1 ? 'bg-emerald-50/70' : 'bg-white'}">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="font-bold text-sm text-slate-900">${idx + 1}. ${escapeHtml(step.label)}</p>
              <p class="text-xs text-slate-600 mt-0.5">${escapeHtml(step.rumus)}</p>
              <p class="text-[11px] text-slate-400 mt-0.5">${escapeHtml(step.keterangan)}</p>
            </div>
            <p class="font-extrabold text-sm sm:text-base whitespace-nowrap ${step.nilai < 0 ? 'text-rose-700' : 'text-slate-900'}">
              ${formatRupiah(step.nilai)}
            </p>
          </div>
        </div>
      `
    )
    .join('');
}

function renderKejadianList(items: KejadianItem[]) {
  if (items.length === 0) {
    listKejadianHariIni.innerHTML = `
      <div class="text-center py-8 text-sm text-slate-400 border border-dashed border-slate-200 rounded-xl">
        Belum ada kejadian keluar/masuk yang dicatat pada tanggal ini.
      </div>
    `;
    return;
  }

  listKejadianHariIni.innerHTML = items
    .map((item) => {
      const badgeClass = WARNA_BADGE_JENIS[item.jenis] || 'bg-slate-100 text-slate-800';
      const dariLabel = item.dari_kantong ? LABEL_KANTONG[item.dari_kantong as keyof typeof LABEL_KANTONG] || item.dari_kantong : '-';
      const keLabel = item.ke_kantong ? LABEL_KANTONG[item.ke_kantong as keyof typeof LABEL_KANTONG] || item.ke_kantong : '-';
      const detailTambahan = [
        item.supplier_nama ? `Supplier: ${item.supplier_nama}` : '',
        item.pembeli_nama ? `Pembeli: ${item.pembeli_nama}` : '',
        item.kategori ? `Kategori: ${item.kategori}` : '',
        item.jatuh_tempo ? `Jatuh tempo: ${item.jatuh_tempo}` : '',
        item.catatan ? item.catatan : '',
      ]
        .filter(Boolean)
        .join(' • ');

      return `
        <div class="rounded-xl border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${badgeClass}">
                ${escapeHtml(LABEL_JENIS_SINGKAT[item.jenis] || item.jenis)}
              </span>
              <span class="text-xs text-slate-500">${escapeHtml(dariLabel)} → ${escapeHtml(keLabel)}</span>
            </div>
            ${detailTambahan ? `<p class="text-xs text-slate-600">${escapeHtml(detailTambahan)}</p>` : ''}
            ${item.foto_nota ? `<a href="/uploads/nota/${encodeURIComponent(item.foto_nota)}" target="_blank" class="inline-block text-xs font-semibold text-emerald-700 hover:underline">📎 Lihat foto nota</a>` : ''}
          </div>
          <div class="flex items-center justify-between sm:justify-end gap-3 shrink-0">
            <p class="font-extrabold text-base text-slate-900">${formatRupiah(item.jumlah)}</p>
            <div class="flex items-center gap-1.5">
              <button type="button" data-edit="${item.id}" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Ubah</button>
              <button type="button" data-delete="${item.id}" class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold">Hapus</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  listKejadianHariIni.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.edit);
      const found = items.find((i) => i.id === id);
      if (found) openEditKejadian(found);
    });
  });

  listKejadianHariIni.querySelectorAll<HTMLButtonElement>('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.delete);
      if (!confirm('Yakin ingin menghapus kejadian ini?')) return;
      try {
        await apiDelete(`/api/kejadian/${id}`);
        showToast('Kejadian berhasil dihapus.');
        await loadTanggal(inputTanggal.value);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal menghapus.', 'error');
      }
    });
  });
}

function openEditKejadian(item: KejadianItem) {
  editKejadianId.value = String(item.id);
  judulFormKejadian.textContent = 'Ubah Kejadian';
  kjJenis.value = item.jenis;
  updateFormFieldsByJenis(item.dari_kantong || undefined);
  kjJumlah.value = formatAngka(item.jumlah);
  kjSupplier.value = item.supplier_id ? String(item.supplier_id) : '';
  kjPembeli.value = item.pembeli_id ? String(item.pembeli_id) : '';
  kjJatuhTempo.value = item.jatuh_tempo || '';
  kjKategori.value = item.kategori || '';
  kjCatatan.value = item.catatan || '';
  kjFotoNota.value = '';
  formKejadianCepat.classList.remove('hidden');
  formKejadianCepat.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function resetFormKejadian() {
  editKejadianId.value = '';
  judulFormKejadian.textContent = 'Tambah Kejadian Baru';
  formKejadianCepat.reset();
  updateFormFieldsByJenis();
  formKejadianCepat.classList.add('hidden');
}

async function loadTanggal(tanggal: string) {
  try {
    const res = await apiGet<TutupHariResponse>(`/api/tutup-hari?tanggal=${encodeURIComponent(tanggal)}`);
    const d = res.data!;
    currentData = d;

    const url = new URL(window.location.href);
    url.searchParams.set('tanggal', tanggal);
    window.history.replaceState({}, '', url.toString());

    textRecehKemarin.textContent = formatRupiah(d.receh_ditinggal_kemarin);
    uangDibawaPagi.value = d.tutup_hari ? formatAngka(d.tutup_hari.uang_dibawa_pagi) : '';
    setoranMalam.value = d.tutup_hari ? formatAngka(d.tutup_hari.setoran_malam) : '';
    recehDitinggal.value = formatAngka(d.default_receh_ditinggal);
    catatanTutupHari.value = d.tutup_hari?.catatan || '';

    if (d.tutup_hari?.is_data_lama) {
      bannerStatus.innerHTML = `<div class="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs font-semibold text-amber-900">📚 Tanggal ${formatTanggalId(tanggal, true)} tercatat sebagai Data Lama (dari buku ibu). Jika disimpan di sini, akan diubah jadi catatan Tutup Hari lengkap.</div>`;
    } else if (d.tutup_hari?.status === 'DITUTUP') {
      bannerStatus.innerHTML = `<div class="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-bold text-emerald-800">✓ ${formatTanggalId(tanggal, true)} — Sudah Tutup Hari (masih bisa diperbaiki jika ada nota menyusul).</div>`;
    } else {
      bannerStatus.innerHTML = `<div class="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs font-semibold text-amber-900">⚠️ ${formatTanggalId(tanggal, true)} — Belum Ditutup. Isi setoran malam lalu klik "Simpan & Tutup Hari".</div>`;
    }

    renderHitungan(d.hitungan);
    renderKejadianList(d.kejadian_hari_ini);
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat data Tutup Hari.', 'error');
  }
}

async function simpanTutupHari(status: 'TERBUKA' | 'DITUTUP') {
  try {
    const res = await apiPost('/api/tutup-hari', {
      tanggal: inputTanggal.value,
      uang_dibawa_pagi: parseRupiah(uangDibawaPagi.value),
      setoran_malam: parseRupiah(setoranMalam.value),
      receh_ditinggal: parseRupiah(recehDitinggal.value),
      status,
      catatan: catatanTutupHari.value.trim(),
    });
    showToast(res.message || 'Berhasil disimpan!');
    await loadTanggal(inputTanggal.value);
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal menyimpan Tutup Hari.', 'error');
  }
}

formTutupHari.addEventListener('submit', (e) => {
  e.preventDefault();
  simpanTutupHari('DITUTUP');
});

btnSimpanTerbuka.addEventListener('click', () => simpanTutupHari('TERBUKA'));

inputTanggal.addEventListener('change', () => {
  if (inputTanggal.value) loadTanggal(inputTanggal.value);
});

document.getElementById('btnPrevDay')?.addEventListener('click', () => {
  inputTanggal.value = shiftDate(inputTanggal.value, -1);
  loadTanggal(inputTanggal.value);
});

document.getElementById('btnNextDay')?.addEventListener('click', () => {
  inputTanggal.value = shiftDate(inputTanggal.value, 1);
  loadTanggal(inputTanggal.value);
});

btnToggleFormKejadian.addEventListener('click', () => {
  if (formKejadianCepat.classList.contains('hidden')) {
    resetFormKejadian();
    formKejadianCepat.classList.remove('hidden');
  } else {
    formKejadianCepat.classList.add('hidden');
  }
});

btnBatalKejadian.addEventListener('click', resetFormKejadian);
kjJenis.addEventListener('change', () => updateFormFieldsByJenis());

formKejadianCepat.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData();
  fd.append('tanggal', inputTanggal.value);
  fd.append('jenis', kjJenis.value);
  fd.append('dari_kantong', kjDariKantong.value);
  fd.append('jumlah', String(parseRupiah(kjJumlah.value)));
  if (kjSupplier.value) fd.append('supplier_id', kjSupplier.value);
  if (kjPembeli.value) fd.append('pembeli_id', kjPembeli.value);
  if (kjJatuhTempo.value) fd.append('jatuh_tempo', kjJatuhTempo.value);
  if (kjKategori.value.trim()) fd.append('kategori', kjKategori.value.trim());
  if (kjCatatan.value.trim()) fd.append('catatan', kjCatatan.value.trim());
  if (kjFotoNota.files && kjFotoNota.files[0]) {
    fd.append('foto_nota', kjFotoNota.files[0]);
  }

  try {
    if (editKejadianId.value) {
      await apiPut(`/api/kejadian/${editKejadianId.value}`, fd);
      showToast('Kejadian berhasil diperbarui.');
    } else {
      await apiPost('/api/kejadian', fd);
      showToast('Kejadian berhasil dicatat.');
    }
    resetFormKejadian();
    await loadTanggal(inputTanggal.value);
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal menyimpan kejadian.', 'error');
  }
});

// Live preview angka penjualan saat ibu mengetik angka laci
[uangDibawaPagi, setoranMalam, recehDitinggal].forEach((el) => {
  el.addEventListener('input', () => {
    if (!currentData) return;
    const laciAwal = currentData.receh_ditinggal_kemarin + parseRupiah(uangDibawaPagi.value);
    const laciAkhir = parseRupiah(setoranMalam.value) + parseRupiah(recehDitinggal.value);
    const uangMasuk = laciAkhir - laciAwal + currentData.hitungan.keluar_dari_laci;
    const jualTunai = uangMasuk - currentData.hitungan.pelunasan_kasbon_ke_laci;
    const jualTotal = jualTunai + currentData.hitungan.qris_masuk + currentData.hitungan.kasbon_baru;
    resPenjualanTunai.textContent = formatRupiah(jualTunai);
    resPenjualanTotal.textContent = formatRupiah(jualTotal);
    if (uangMasuk < 0 || jualTunai < 0) {
      boxPeringatan.classList.remove('hidden');
      textPeringatan.textContent = 'Kemungkinan ada uang keluar yang belum dicatat.';
    } else {
      boxPeringatan.classList.add('hidden');
    }
  });
});

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const ctx = await initProtectedPage('tutup-hari');
    kasbonAktif = ctx.pengaturan.fitur_kasbon_aktif;
    initAllRupiahInputs();

    const [aturanRes] = await Promise.all([
      apiGet<Record<JenisKejadian, AturanKejadian>>('/api/kejadian/aturan'),
      loadOptionalMasters(),
    ]);
    aturanMap = aturanRes.data!;
    populateJenisDropdown();

    const params = new URLSearchParams(window.location.search);
    const tgl = params.get('tanggal') || getTodayWib();
    inputTanggal.value = tgl;
    await loadTanggal(tgl);
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat halaman.', 'error');
  }
});
