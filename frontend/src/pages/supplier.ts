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

interface SupplierItem {
  id: number;
  nama: string;
  kontak: string | null;
  alamat: string | null;
  utang_awal: number;
  catatan: string | null;
  total_kulakan_utang: number;
  total_bayar_utang: number;
  sisa_utang: number;
  jatuh_tempo_terdekat: string | null;
}

interface SupplierDetailResponse {
  supplier: SupplierItem;
  riwayat: Array<{
    id: number;
    tanggal: string;
    jenis: JenisKejadian;
    jumlah: number;
    dari_kantong: string | null;
    jatuh_tempo: string | null;
    catatan: string | null;
  }>;
}

let supplierList: SupplierItem[] = [];

const totalSisaUtangEl = document.getElementById('totalSisaUtang') as HTMLElement;
const formSupplier = document.getElementById('formSupplier') as HTMLFormElement;
const formSupplierTitle = document.getElementById('formSupplierTitle') as HTMLElement;
const btnBatalSupplier = document.getElementById('btnBatalSupplier') as HTMLButtonElement;
const supplierIdInput = document.getElementById('supplierId') as HTMLInputElement;
const supNama = document.getElementById('supNama') as HTMLInputElement;
const supKontak = document.getElementById('supKontak') as HTMLInputElement;
const supUtangAwal = document.getElementById('supUtangAwal') as HTMLInputElement;
const supAlamat = document.getElementById('supAlamat') as HTMLInputElement;
const supCatatan = document.getElementById('supCatatan') as HTMLInputElement;
const listSupplierEl = document.getElementById('listSupplier') as HTMLElement;

const modalTransaksi = document.getElementById('modalTransaksi') as HTMLDivElement;
const modalTxTitle = document.getElementById('modalTxTitle') as HTMLElement;
const formTransaksiSupplier = document.getElementById('formTransaksiSupplier') as HTMLFormElement;
const txSupplierId = document.getElementById('txSupplierId') as HTMLInputElement;
const txJenis = document.getElementById('txJenis') as HTMLInputElement;
const txTanggal = document.getElementById('txTanggal') as HTMLInputElement;
const txWrapKantong = document.getElementById('txWrapKantong') as HTMLDivElement;
const txDariKantong = document.getElementById('txDariKantong') as HTMLSelectElement;
const txJumlah = document.getElementById('txJumlah') as HTMLInputElement;
const txWrapJatuhTempo = document.getElementById('txWrapJatuhTempo') as HTMLDivElement;
const txJatuhTempo = document.getElementById('txJatuhTempo') as HTMLInputElement;
const txCatatan = document.getElementById('txCatatan') as HTMLInputElement;

const modalRiwayat = document.getElementById('modalRiwayat') as HTMLDivElement;
const modalRiwayatTitle = document.getElementById('modalRiwayatTitle') as HTMLElement;
const modalRiwayatBody = document.getElementById('modalRiwayatBody') as HTMLDivElement;

function resetFormSupplier() {
  supplierIdInput.value = '';
  formSupplierTitle.textContent = '+ Tambah Supplier Baru';
  btnBatalSupplier.classList.add('hidden');
  formSupplier.reset();
}

function openModalTx(supplier: SupplierItem, jenis: 'BAYAR_UTANG' | 'KULAKAN_UTANG') {
  txSupplierId.value = String(supplier.id);
  txJenis.value = jenis;
  txTanggal.value = getTodayWib();
  txJumlah.value = jenis === 'BAYAR_UTANG' && supplier.sisa_utang > 0 ? formatAngka(supplier.sisa_utang) : '';
  txJatuhTempo.value = '';
  txCatatan.value = '';

  if (jenis === 'BAYAR_UTANG') {
    modalTxTitle.textContent = `Bayar Utang — ${supplier.nama}`;
    txWrapKantong.classList.remove('hidden');
    txWrapJatuhTempo.classList.add('hidden');
  } else {
    modalTxTitle.textContent = `Catat Kulakan Utang — ${supplier.nama}`;
    txWrapKantong.classList.add('hidden');
    txWrapJatuhTempo.classList.remove('hidden');
  }
  modalTransaksi.classList.remove('hidden');
}

async function openRiwayat(id: number) {
  try {
    const res = await apiGet<SupplierDetailResponse>(`/api/supplier/${id}`);
    const { supplier, riwayat } = res.data!;
    modalRiwayatTitle.textContent = `Riwayat — ${supplier.nama} (Sisa: ${formatRupiah(supplier.sisa_utang)})`;

    if (riwayat.length === 0) {
      modalRiwayatBody.innerHTML = `<p class="text-slate-400 text-center py-6">Belum ada riwayat kulakan utang atau pembayaran.</p>`;
    } else {
      modalRiwayatBody.innerHTML = riwayat
        .map((r) => {
          const isBayar = r.jenis === 'BAYAR_UTANG';
          return `
            <div class="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3">
              <div>
                <p class="font-bold text-slate-900">
                  ${escapeHtml(LABEL_JENIS_SINGKAT[r.jenis] || r.jenis)}
                  <span class="text-xs font-normal text-slate-500">• ${formatTanggalSingkat(r.tanggal)}</span>
                </p>
                <p class="text-xs text-slate-500">
                  ${r.jatuh_tempo ? `Jatuh tempo: ${formatTanggalSingkat(r.jatuh_tempo)} • ` : ''}
                  ${r.catatan ? escapeHtml(r.catatan) : ''}
                </p>
              </div>
              <p class="font-extrabold ${isBayar ? 'text-emerald-700' : 'text-orange-700'}">
                ${isBayar ? '-' : '+'}${formatRupiah(r.jumlah)}
              </p>
            </div>
          `;
        })
        .join('');
    }
    modalRiwayat.classList.remove('hidden');
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat riwayat.', 'error');
  }
}

async function loadSuppliers() {
  try {
    const res = await apiGet<SupplierItem[]>('/api/supplier');
    supplierList = res.data || [];
    const totalSisa = supplierList.reduce((sum, s) => sum + Math.max(0, s.sisa_utang), 0);
    totalSisaUtangEl.textContent = formatRupiah(totalSisa);
    renderSuppliers();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat daftar supplier.', 'error');
  }
}

function renderSuppliers() {
  if (supplierList.length === 0) {
    listSupplierEl.innerHTML = `
      <div class="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">
        Belum ada supplier. Tambahkan supplier di form atas.
      </div>
    `;
    return;
  }

  listSupplierEl.innerHTML = supplierList
    .map((s) => {
      const lunas = s.sisa_utang <= 0;
      return `
        <div class="bg-white rounded-2xl border ${lunas ? 'border-slate-200' : 'border-orange-200'} shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="font-bold text-base text-slate-900">${escapeHtml(s.nama)}</h3>
              ${lunas ? `<span class="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">Lunas</span>` : `<span class="px-2 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-orange-800">Masih Utang</span>`}
              ${s.jatuh_tempo_terdekat ? `<span class="text-xs font-semibold text-amber-700">⏰ Jatuh tempo: ${formatTanggalSingkat(s.jatuh_tempo_terdekat)}</span>` : ''}
            </div>
            <p class="text-xs text-slate-500">
              ${[s.kontak ? `HP: ${s.kontak}` : '', s.alamat || '', s.catatan || ''].filter(Boolean).map(escapeHtml).join(' • ') || 'Tidak ada keterangan tambahan'}
            </p>
            <p class="text-xs text-slate-500">
              Total kulakan utang: <strong>${formatRupiah(s.total_kulakan_utang + s.utang_awal)}</strong> • Sudah dibayar: <strong>${formatRupiah(s.total_bayar_utang)}</strong>
            </p>
          </div>
          <div class="flex flex-col sm:items-end gap-2 shrink-0">
            <div class="text-left sm:text-right">
              <p class="text-[11px] text-slate-500 font-semibold">Sisa Utang</p>
              <p class="text-xl font-extrabold ${lunas ? 'text-emerald-700' : 'text-orange-700'}">${formatRupiah(s.sisa_utang)}</p>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" data-bayar="${s.id}" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">Bayar Utang</button>
              <button type="button" data-kulakan="${s.id}" class="px-3 py-1.5 rounded-lg bg-orange-100 hover:bg-orange-200 text-orange-900 text-xs font-bold">+ Utang</button>
              <button type="button" data-riwayat="${s.id}" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Riwayat</button>
              <button type="button" data-edit="${s.id}" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Ubah</button>
              <button type="button" data-delete="${s.id}" class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold">Hapus</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  listSupplierEl.querySelectorAll<HTMLButtonElement>('[data-bayar]').forEach((b) =>
    b.addEventListener('click', () => {
      const s = supplierList.find((x) => x.id === Number(b.dataset.bayar));
      if (s) openModalTx(s, 'BAYAR_UTANG');
    })
  );
  listSupplierEl.querySelectorAll<HTMLButtonElement>('[data-kulakan]').forEach((b) =>
    b.addEventListener('click', () => {
      const s = supplierList.find((x) => x.id === Number(b.dataset.kulakan));
      if (s) openModalTx(s, 'KULAKAN_UTANG');
    })
  );
  listSupplierEl.querySelectorAll<HTMLButtonElement>('[data-riwayat]').forEach((b) =>
    b.addEventListener('click', () => openRiwayat(Number(b.dataset.riwayat)))
  );
  listSupplierEl.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach((b) =>
    b.addEventListener('click', () => {
      const s = supplierList.find((x) => x.id === Number(b.dataset.edit));
      if (!s) return;
      supplierIdInput.value = String(s.id);
      formSupplierTitle.textContent = `✏️ Ubah Supplier — ${s.nama}`;
      btnBatalSupplier.classList.remove('hidden');
      supNama.value = s.nama;
      supKontak.value = s.kontak || '';
      supUtangAwal.value = s.utang_awal ? formatAngka(s.utang_awal) : '';
      supAlamat.value = s.alamat || '';
      supCatatan.value = s.catatan || '';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    })
  );
  listSupplierEl.querySelectorAll<HTMLButtonElement>('[data-delete]').forEach((b) =>
    b.addEventListener('click', async () => {
      if (!confirm('Nonaktifkan supplier ini? Riwayat transaksi lama tetap tersimpan.')) return;
      try {
        await apiDelete(`/api/supplier/${b.dataset.delete}`);
        showToast('Supplier dinonaktifkan.');
        await loadSuppliers();
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal menghapus.', 'error');
      }
    })
  );
}

btnBatalSupplier.addEventListener('click', resetFormSupplier);

formSupplier.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    nama: supNama.value.trim(),
    kontak: supKontak.value.trim(),
    utang_awal: parseRupiah(supUtangAwal.value),
    alamat: supAlamat.value.trim(),
    catatan: supCatatan.value.trim(),
  };
  try {
    if (supplierIdInput.value) {
      await apiPut(`/api/supplier/${supplierIdInput.value}`, payload);
      showToast('Data supplier diperbarui.');
    } else {
      await apiPost('/api/supplier', payload);
      showToast('Supplier berhasil ditambahkan.');
    }
    resetFormSupplier();
    await loadSuppliers();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal menyimpan supplier.', 'error');
  }
});

formTransaksiSupplier.addEventListener('submit', async (e) => {
  e.preventDefault();
  const jenis = txJenis.value;
  try {
    await apiPost('/api/kejadian', {
      tanggal: txTanggal.value,
      jenis,
      dari_kantong: jenis === 'BAYAR_UTANG' ? txDariKantong.value : 'UTANG_SUPPLIER',
      jumlah: parseRupiah(txJumlah.value),
      supplier_id: Number(txSupplierId.value),
      jatuh_tempo: jenis === 'KULAKAN_UTANG' && txJatuhTempo.value ? txJatuhTempo.value : null,
      catatan: txCatatan.value.trim() || null,
    });
    showToast(jenis === 'BAYAR_UTANG' ? 'Pembayaran utang dicatat!' : 'Kulakan utang dicatat!');
    modalTransaksi.classList.add('hidden');
    await loadSuppliers();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.', 'error');
  }
});

document.getElementById('btnTutupModalTx')?.addEventListener('click', () => modalTransaksi.classList.add('hidden'));
document.getElementById('btnTutupModalRiwayat')?.addEventListener('click', () => modalRiwayat.classList.add('hidden'));

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await initProtectedPage('supplier');
    initAllRupiahInputs();
    await loadSuppliers();
    const idParam = new URLSearchParams(window.location.search).get('id');
    if (idParam && /^\d+$/.test(idParam)) {
      openRiwayat(Number(idParam));
    }
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat halaman.', 'error');
  }
});
