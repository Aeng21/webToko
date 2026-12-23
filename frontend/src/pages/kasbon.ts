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
import { initAllRupiahInputs } from '../lib/rupiahInput.ts';
import { LABEL_JENIS_SINGKAT, JenisKejadian } from '../lib/constants.ts';

interface PembeliItem {
  id: number;
  nama: string;
  kontak: string | null;
  kasbon_awal: number;
  total_kasbon_baru: number;
  total_pelunasan: number;
  sisa_kasbon: number;
}

let pembeliList: PembeliItem[] = [];

const totalKasbonEl = document.getElementById('totalKasbon') as HTMLElement;
const formPembeli = document.getElementById('formPembeli') as HTMLFormElement;
const formPembeliTitle = document.getElementById('formPembeliTitle') as HTMLElement;
const btnBatalPembeli = document.getElementById('btnBatalPembeli') as HTMLButtonElement;
const pembeliIdInput = document.getElementById('pembeliId') as HTMLInputElement;
const pemNama = document.getElementById('pemNama') as HTMLInputElement;
const pemKontak = document.getElementById('pemKontak') as HTMLInputElement;
const pemKasbonAwal = document.getElementById('pemKasbonAwal') as HTMLInputElement;
const listPembeliEl = document.getElementById('listPembeli') as HTMLElement;

const modalKasbon = document.getElementById('modalKasbon') as HTMLDivElement;
const modalKasbonTitle = document.getElementById('modalKasbonTitle') as HTMLElement;
const formTxKasbon = document.getElementById('formTxKasbon') as HTMLFormElement;
const txPembeliId = document.getElementById('txPembeliId') as HTMLInputElement;
const txKasbonJenis = document.getElementById('txKasbonJenis') as HTMLInputElement;
const txKasbonTanggal = document.getElementById('txKasbonTanggal') as HTMLInputElement;
const txKasbonJumlah = document.getElementById('txKasbonJumlah') as HTMLInputElement;
const txKasbonCatatan = document.getElementById('txKasbonCatatan') as HTMLInputElement;

const modalRiwayatPembeli = document.getElementById('modalRiwayatPembeli') as HTMLDivElement;
const modalRiwayatPembeliTitle = document.getElementById('modalRiwayatPembeliTitle') as HTMLElement;
const modalRiwayatPembeliBody = document.getElementById('modalRiwayatPembeliBody') as HTMLDivElement;

function resetFormPembeli() {
  pembeliIdInput.value = '';
  formPembeliTitle.textContent = '+ Tambah Pembeli Kasbon';
  btnBatalPembeli.classList.add('hidden');
  formPembeli.reset();
}

function openModalTx(pembeli: PembeliItem, jenis: 'KASBON_BARU' | 'PELUNASAN_KASBON') {
  txPembeliId.value = String(pembeli.id);
  txKasbonJenis.value = jenis;
  txKasbonTanggal.value = getTodayWib();
  txKasbonJumlah.value = jenis === 'PELUNASAN_KASBON' && pembeli.sisa_kasbon > 0 ? formatAngka(pembeli.sisa_kasbon) : '';
  txKasbonCatatan.value = '';
  modalKasbonTitle.textContent =
    jenis === 'PELUNASAN_KASBON' ? `Pelunasan Kasbon — ${pembeli.nama}` : `Catat Kasbon Baru — ${pembeli.nama}`;
  modalKasbon.classList.remove('hidden');
}

async function openRiwayat(id: number) {
  try {
    const res = await apiGet<{
      pembeli: PembeliItem;
      riwayat: Array<{ id: number; tanggal: string; jenis: JenisKejadian; jumlah: number; catatan: string | null }>;
    }>(`/api/kasbon/pembeli/${id}`);
    const { pembeli, riwayat } = res.data!;
    modalRiwayatPembeliTitle.textContent = `Riwayat Kasbon — ${pembeli.nama} (Sisa: ${formatRupiah(pembeli.sisa_kasbon)})`;
    modalRiwayatPembeliBody.innerHTML =
      riwayat.length === 0
        ? `<p class="text-slate-400 text-center py-6">Belum ada riwayat kasbon.</p>`
        : riwayat
            .map((r) => {
              const isLunas = r.jenis === 'PELUNASAN_KASBON';
              return `
                <div class="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3">
                  <div>
                    <p class="font-bold text-slate-900">${escapeHtml(LABEL_JENIS_SINGKAT[r.jenis] || r.jenis)} • <span class="text-xs font-normal text-slate-500">${formatTanggalSingkat(r.tanggal)}</span></p>
                    ${r.catatan ? `<p class="text-xs text-slate-500">${escapeHtml(r.catatan)}</p>` : ''}
                  </div>
                  <p class="font-extrabold ${isLunas ? 'text-emerald-700' : 'text-amber-700'}">${isLunas ? '-' : '+'}${formatRupiah(r.jumlah)}</p>
                </div>
              `;
            })
            .join('');
    modalRiwayatPembeli.classList.remove('hidden');
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat riwayat.', 'error');
  }
}

async function loadPembeli() {
  const res = await apiGet<PembeliItem[]>('/api/kasbon/pembeli');
  pembeliList = res.data || [];
  const total = pembeliList.reduce((sum, p) => sum + Math.max(0, p.sisa_kasbon), 0);
  totalKasbonEl.textContent = formatRupiah(total);

  if (pembeliList.length === 0) {
    listPembeliEl.innerHTML = `<div class="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">Belum ada pembeli kasbon.</div>`;
    return;
  }

  listPembeliEl.innerHTML = pembeliList
    .map((p) => {
      const lunas = p.sisa_kasbon <= 0;
      return `
        <div class="bg-white rounded-2xl border ${lunas ? 'border-slate-200' : 'border-amber-200'} shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2">
              <h3 class="font-bold text-base text-slate-900">${escapeHtml(p.nama)}</h3>
              ${lunas ? `<span class="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">Lunas</span>` : `<span class="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">Belum Lunas</span>`}
            </div>
            ${p.kontak ? `<p class="text-xs text-slate-500 mt-0.5">HP: ${escapeHtml(p.kontak)}</p>` : ''}
          </div>
          <div class="flex flex-col sm:items-end gap-2">
            <p class="text-xl font-extrabold ${lunas ? 'text-emerald-700' : 'text-amber-700'}">${formatRupiah(p.sisa_kasbon)}</p>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" data-lunas="${p.id}" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">Bayar Kasbon</button>
              <button type="button" data-tambah="${p.id}" class="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold">+ Kasbon</button>
              <button type="button" data-riwayat="${p.id}" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Riwayat</button>
              <button type="button" data-edit="${p.id}" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Ubah</button>
              <button type="button" data-delete="${p.id}" class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold">Hapus</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  listPembeliEl.querySelectorAll<HTMLButtonElement>('[data-lunas]').forEach((b) =>
    b.addEventListener('click', () => {
      const p = pembeliList.find((x) => x.id === Number(b.dataset.lunas));
      if (p) openModalTx(p, 'PELUNASAN_KASBON');
    })
  );
  listPembeliEl.querySelectorAll<HTMLButtonElement>('[data-tambah]').forEach((b) =>
    b.addEventListener('click', () => {
      const p = pembeliList.find((x) => x.id === Number(b.dataset.tambah));
      if (p) openModalTx(p, 'KASBON_BARU');
    })
  );
  listPembeliEl.querySelectorAll<HTMLButtonElement>('[data-riwayat]').forEach((b) =>
    b.addEventListener('click', () => openRiwayat(Number(b.dataset.riwayat)))
  );
  listPembeliEl.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach((b) =>
    b.addEventListener('click', () => {
      const p = pembeliList.find((x) => x.id === Number(b.dataset.edit));
      if (!p) return;
      pembeliIdInput.value = String(p.id);
      formPembeliTitle.textContent = `✏️ Ubah Pembeli — ${p.nama}`;
      btnBatalPembeli.classList.remove('hidden');
      pemNama.value = p.nama;
      pemKontak.value = p.kontak || '';
      pemKasbonAwal.value = p.kasbon_awal ? formatAngka(p.kasbon_awal) : '';
    })
  );
  listPembeliEl.querySelectorAll<HTMLButtonElement>('[data-delete]').forEach((b) =>
    b.addEventListener('click', async () => {
      if (!confirm('Nonaktifkan pembeli ini?')) return;
      await apiDelete(`/api/kasbon/pembeli/${b.dataset.delete}`);
      showToast('Pembeli dinonaktifkan.');
      await loadPembeli();
    })
  );
}

btnBatalPembeli.addEventListener('click', resetFormPembeli);

formPembeli.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    nama: pemNama.value.trim(),
    kontak: pemKontak.value.trim(),
    kasbon_awal: parseRupiah(pemKasbonAwal.value),
  };
  try {
    if (pembeliIdInput.value) {
      await apiPut(`/api/kasbon/pembeli/${pembeliIdInput.value}`, payload);
      showToast('Data pembeli diperbarui.');
    } else {
      await apiPost('/api/kasbon/pembeli', payload);
      showToast('Pembeli berhasil ditambahkan.');
    }
    resetFormPembeli();
    await loadPembeli();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal menyimpan pembeli.', 'error');
  }
});

formTxKasbon.addEventListener('submit', async (e) => {
  e.preventDefault();
  const jenis = txKasbonJenis.value;
  try {
    await apiPost('/api/kejadian', {
      tanggal: txKasbonTanggal.value,
      jenis,
      dari_kantong: jenis === 'KASBON_BARU' ? 'BARANG' : 'KASBON',
      jumlah: parseRupiah(txKasbonJumlah.value),
      pembeli_id: Number(txPembeliId.value),
      catatan: txKasbonCatatan.value.trim() || null,
    });
    showToast(jenis === 'PELUNASAN_KASBON' ? 'Pelunasan kasbon dicatat!' : 'Kasbon baru dicatat!');
    modalKasbon.classList.add('hidden');
    await loadPembeli();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
  }
});

document.getElementById('btnTutupModalKasbon')?.addEventListener('click', () => modalKasbon.classList.add('hidden'));
document.getElementById('btnTutupRiwayatPembeli')?.addEventListener('click', () => modalRiwayatPembeli.classList.add('hidden'));

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await initProtectedPage('kasbon');
    initAllRupiahInputs();
    await loadPembeli();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat halaman.', 'error');
  }
});
