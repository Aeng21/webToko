// ==========================================
// 1. KONFIGURASI & DEKLARASI ELEMEN DOM
// ==========================================
import {
    panggilApi, pesanError, escapeHtml, formatRupiah, formatTanggal, hariIni,
    pasangInputUang, isiInputUang, ambilAngka, NAMA_DARI,
} from './umum';

interface Supplier {
    id: number; nama: string; telepon: string | null; catatan: string | null; utang_awal: number;
    total_ambil: number; total_bayar: number; sisa: number; jatuh_tempo_terdekat: string | null;
}
interface Riwayat { tanggal: string; jenis: string; dari_kantong: string; jumlah: number; jatuh_tempo: string | null; catatan: string | null; }

const totalUtang = document.getElementById('totalUtang') as HTMLSpanElement;
const daftarSupplier = document.getElementById('daftarSupplier') as HTMLDivElement;
const formTambah = document.getElementById('formTambah') as HTMLFormElement;
const namaTambah = document.getElementById('namaTambah') as HTMLInputElement;
const teleponTambah = document.getElementById('teleponTambah') as HTMLInputElement;
const utangAwalTambah = document.getElementById('utangAwalTambah') as HTMLInputElement;
const catatanTambah = document.getElementById('catatanTambah') as HTMLInputElement;

const modalOverlay = document.getElementById('modalEdit') as HTMLDivElement;
const formEdit = document.getElementById('formEdit') as HTMLFormElement;
const namaEdit = document.getElementById('namaEdit') as HTMLInputElement;
const teleponEdit = document.getElementById('teleponEdit') as HTMLInputElement;
const utangAwalEdit = document.getElementById('utangAwalEdit') as HTMLInputElement;
const catatanEdit = document.getElementById('catatanEdit') as HTMLInputElement;
const modalClose = document.getElementById('modalClose') as HTMLButtonElement;
const btnCancelEdit = document.getElementById('btnCancelEdit') as HTMLButtonElement;

const modalRiwayat = document.getElementById('modalRiwayat') as HTMLDivElement;
const riwayatClose = document.getElementById('riwayatClose') as HTMLButtonElement;
const judulRiwayat = document.getElementById('judulRiwayat') as HTMLHeadingElement;
const tbodyRiwayat = document.getElementById('tbodyRiwayat') as HTMLTableSectionElement;

let semuaSupplier: Supplier[] = [];
let currentEditId: number | null = null;

// ==========================================
// 2. FUNGSI API (Fetch ke Backend)
// ==========================================
async function loadData() {
    try {
        const result = await panggilApi<Supplier[]>('/supplier');
        semuaSupplier = result.data;
        renderData();
    } catch (error) {
        alert('Gagal memuat data: ' + pesanError(error));
    }
}

async function createData(data: object) {
    try {
        await panggilApi('/supplier', { method: 'POST', body: data });
        alert('Supplier ditambahkan!');
        formTambah.reset();
        loadData();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

async function updateData(id: number, data: object) {
    try {
        await panggilApi(`/supplier/${id}`, { method: 'PUT', body: data });
        alert('Supplier diubah!');
        closeEditModal();
        loadData();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

async function deleteData(id: number) {
    const s = semuaSupplier.find((x) => x.id === id);
    if (!confirm(`Yakin hapus "${s?.nama ?? 'supplier ini'}"?`)) return;
    try {
        await panggilApi(`/supplier/${id}`, { method: 'DELETE' });
        loadData();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

async function loadRiwayat(id: number) {
    try {
        const result = await panggilApi<Riwayat[]>(`/supplier/${id}/riwayat`);
        renderRiwayat(result.data, semuaSupplier.find((x) => x.id === id));
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

// ==========================================
// 3. FUNGSI UI & TAMPILAN
// ==========================================
function renderData() {
    totalUtang.textContent = formatRupiah(semuaSupplier.reduce((t, s) => t + s.sisa, 0));
    if (semuaSupplier.length === 0) {
        daftarSupplier.innerHTML = '<p class="keterangan">Belum ada supplier. Tambahkan lewat form Tambah supplier.</p>';
        return;
    }
    // Yang masih punya utang ditaruh di atas
    const urut = [...semuaSupplier].sort((a, b) => Number(b.sisa > 0) - Number(a.sisa > 0) || a.nama.localeCompare(b.nama));
    const hari = hariIni();
    daftarSupplier.innerHTML = `
      <div class="tabel-wrap"><table>
        <thead><tr><th>Toko</th><th class="angka">Sisa utang</th><th>Jatuh tempo</th><th></th></tr></thead>
        <tbody>${urut.map((s) => {
            const lewat = s.jatuh_tempo_terdekat !== null && s.jatuh_tempo_terdekat < hari;
            return `
              <tr>
                <td><b>${escapeHtml(s.nama)}</b>${s.telepon || s.catatan ? `<div class="keterangan">${escapeHtml([s.telepon, s.catatan].filter(Boolean).join(', '))}</div>` : ''}</td>
                <td class="angka">${s.sisa > 0 ? `<b>${formatRupiah(s.sisa)}</b>` : '<span class="label-pasti">Lunas</span>'}</td>
                <td>${s.jatuh_tempo_terdekat ? `${escapeHtml(formatTanggal(s.jatuh_tempo_terdekat, false))}${lewat ? ' <span class="label-perkiraan" style="background:var(--merah-50);color:var(--merah)">lewat</span>' : ''}` : '-'}</td>
                <td class="aksi">
                  <button class="btn-kecil btn-biasa riwayat-btn" data-id="${s.id}">Riwayat</button>
                  <button class="btn-kecil edit-btn" data-id="${s.id}">Ubah</button>
                  <button class="btn-kecil btn-hapus delete-btn" data-id="${s.id}">Hapus</button>
                </td>
              </tr>`;
        }).join('')}</tbody>
      </table></div>`;

    document.querySelectorAll('.riwayat-btn').forEach((btn) => {
        btn.addEventListener('click', () => openRiwayat(Number((btn as HTMLButtonElement).dataset.id)));
    });
    document.querySelectorAll('.edit-btn').forEach((btn) => {
        btn.addEventListener('click', () => openEditModal(Number((btn as HTMLButtonElement).dataset.id)));
    });
    document.querySelectorAll('.delete-btn').forEach((btn) => {
        btn.addEventListener('click', () => deleteData(Number((btn as HTMLButtonElement).dataset.id)));
    });
}

function openRiwayat(id: number) {
    const s = semuaSupplier.find((x) => x.id === id);
    judulRiwayat.textContent = `Riwayat utang: ${s?.nama ?? ''}`;
    tbodyRiwayat.innerHTML = '<tr><td colspan="3">Memuat...</td></tr>';
    modalRiwayat.classList.add('active');
    loadRiwayat(id);
}

function renderRiwayat(data: Riwayat[], s: Supplier | undefined) {
    let html = data.map((r) => {
        const ambil = r.jenis === 'KULAKAN_UTANG';
        const ket = ambil
            ? `Ambil barang (utang)${r.jatuh_tempo ? `<br />bayar paling lambat ${escapeHtml(formatTanggal(r.jatuh_tempo, false))}` : ''}`
            : `Bayar utang ${escapeHtml(NAMA_DARI[r.dari_kantong] ?? '')}`;
        return `
          <tr>
            <td>${escapeHtml(formatTanggal(r.tanggal, false))}</td>
            <td>${ket}${r.catatan ? `<br /><span class="keterangan">${escapeHtml(r.catatan)}</span>` : ''}</td>
            <td class="angka">${ambil ? '+' : '−'} ${formatRupiah(r.jumlah)}</td>
          </tr>`;
    }).join('');
    if (s && s.utang_awal > 0) {
        html += `<tr><td>-</td><td>Utang sebelum pakai aplikasi</td><td class="angka">+ ${formatRupiah(s.utang_awal)}</td></tr>`;
    }
    if (s) {
        html += `<tr><td colspan="2"><b>Sisa utang</b></td><td class="angka"><b>${formatRupiah(s.sisa)}</b></td></tr>`;
    }
    tbodyRiwayat.innerHTML = html || '<tr><td colspan="3">Belum ada catatan</td></tr>';
}

function openEditModal(id: number) {
    const s = semuaSupplier.find((x) => x.id === id);
    if (!s) return;
    currentEditId = id;
    namaEdit.value = s.nama;
    teleponEdit.value = s.telepon ?? '';
    isiInputUang(utangAwalEdit, s.utang_awal);
    catatanEdit.value = s.catatan ?? '';
    modalOverlay.classList.add('active');
}

function closeEditModal() {
    modalOverlay.classList.remove('active');
    currentEditId = null;
    formEdit.reset();
}

// ==========================================
// 4. EVENT LISTENERS UTAMA
// ==========================================
[utangAwalTambah, utangAwalEdit].forEach(pasangInputUang);

formTambah.addEventListener('submit', (e) => {
    e.preventDefault();
    const nama = namaTambah.value.trim();
    if (!nama) return alert('Nama toko harus diisi!');
    createData({
        nama,
        telepon: teleponTambah.value.trim(),
        utang_awal: ambilAngka(utangAwalTambah.value),
        catatan: catatanTambah.value.trim(),
    });
});

formEdit.addEventListener('submit', (e) => {
    e.preventDefault();
    const nama = namaEdit.value.trim();
    if (!nama) return alert('Nama toko harus diisi!');
    if (currentEditId === null) return alert('ID tidak ditemukan.');
    updateData(currentEditId, {
        nama,
        telepon: teleponEdit.value.trim(),
        utang_awal: ambilAngka(utangAwalEdit.value),
        catatan: catatanEdit.value.trim(),
    });
});

modalClose.addEventListener('click', closeEditModal);
btnCancelEdit.addEventListener('click', closeEditModal);
modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeEditModal();
});
riwayatClose.addEventListener('click', () => modalRiwayat.classList.remove('active'));
modalRiwayat.addEventListener('click', (e) => {
    if (e.target === modalRiwayat) modalRiwayat.classList.remove('active');
});

// ==========================================
// 5. INISIALISASI (Dijalankan Saat Halaman Dimuat)
// ==========================================
document.addEventListener('DOMContentLoaded', loadData);

export { };
