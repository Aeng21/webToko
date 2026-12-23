// ==========================================
// 1. KONFIGURASI & DEKLARASI ELEMEN DOM
// ==========================================
import {
    panggilApi, pesanError, escapeHtml, formatRupiah, formatTanggal,
    pasangInputUang, isiInputUang, ambilAngka,
} from './umum';

interface Barang { id: number; nama: string; kategori: string; satuan: string; harga_modal: number; harga_jual: number; }
interface RiwayatHarga { harga_modal: number; harga_jual: number; dicatat_pada: string; }

const formTambah = document.getElementById('formTambah') as HTMLFormElement;
const namaTambah = document.getElementById('namaTambah') as HTMLInputElement;
const kategoriTambah = document.getElementById('kategoriTambah') as HTMLInputElement;
const satuanTambah = document.getElementById('satuanTambah') as HTMLInputElement;
const modalTambah = document.getElementById('modalTambah') as HTMLInputElement;
const jualTambah = document.getElementById('jualTambah') as HTMLInputElement;
const cari = document.getElementById('cari') as HTMLInputElement;
const tbody = document.getElementById('tbodyBarang') as HTMLDivElement;
const daftarKategori = document.getElementById('daftarKategori') as HTMLDataListElement;

const modalOverlay = document.getElementById('modalEdit') as HTMLDivElement;
const formEdit = document.getElementById('formEdit') as HTMLFormElement;
const namaEdit = document.getElementById('namaEdit') as HTMLInputElement;
const kategoriEdit = document.getElementById('kategoriEdit') as HTMLInputElement;
const satuanEdit = document.getElementById('satuanEdit') as HTMLInputElement;
const modalEdit = document.getElementById('modalEdit2') as HTMLInputElement;
const jualEdit = document.getElementById('jualEdit') as HTMLInputElement;
const modalClose = document.getElementById('modalClose') as HTMLButtonElement;
const btnCancelEdit = document.getElementById('btnCancelEdit') as HTMLButtonElement;

const modalRiwayat = document.getElementById('modalRiwayat') as HTMLDivElement;
const riwayatClose = document.getElementById('riwayatClose') as HTMLButtonElement;
const judulRiwayat = document.getElementById('judulRiwayat') as HTMLHeadingElement;
const tbodyRiwayat = document.getElementById('tbodyRiwayat') as HTMLTableSectionElement;

let semuaBarang: Barang[] = [];
let currentEditId: number | null = null;

// ==========================================
// 2. FUNGSI API (Fetch ke Backend)
// ==========================================
async function loadData() {
    try {
        const result = await panggilApi<Barang[]>('/barang');
        semuaBarang = result.data;
        renderData();
    } catch (error) {
        alert('Gagal memuat data: ' + pesanError(error));
    }
}

async function createData(data: Omit<Barang, 'id'>) {
    try {
        await panggilApi('/barang', { method: 'POST', body: data });
        alert('Barang ditambahkan!');
        formTambah.reset();
        namaTambah.focus();
        loadData();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

async function updateData(id: number, data: Omit<Barang, 'id'>) {
    try {
        await panggilApi(`/barang/${id}`, { method: 'PUT', body: data });
        alert('Barang diubah!');
        closeEditModal();
        loadData();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

async function deleteData(id: number) {
    const b = semuaBarang.find((x) => x.id === id);
    if (!confirm(`Yakin hapus "${b?.nama ?? 'barang ini'}"?`)) return;
    try {
        await panggilApi(`/barang/${id}`, { method: 'DELETE' });
        loadData();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

async function loadRiwayat(id: number) {
    try {
        const result = await panggilApi<RiwayatHarga[]>(`/barang/${id}/riwayat`);
        renderRiwayat(result.data);
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

// ==========================================
// 3. FUNGSI UI & TAMPILAN
// ==========================================
function persenUntung(b: Barang): string {
    if (b.harga_jual <= 0) return '-';
    return `${Math.round(((b.harga_jual - b.harga_modal) / b.harga_jual) * 100)}%`;
}

function renderData() {
    const kata = cari.value.trim().toLowerCase();
    const data = semuaBarang.filter((b) => !kata || b.nama.toLowerCase().includes(kata) || b.kategori.toLowerCase().includes(kata));

    const kategori = [...new Set(semuaBarang.map((b) => b.kategori))];
    daftarKategori.innerHTML = kategori.map((k) => `<option value="${escapeHtml(k)}"></option>`).join('');

    if (data.length === 0) {
        tbody.innerHTML = `<p>${semuaBarang.length ? 'Tidak ada barang yang cocok.' : 'Belum ada barang. Tambahkan lewat form Tambah barang.'}</p>`;
        return;
    }
    tbody.innerHTML = `
      <div class="tabel-wrap"><table>
        <thead><tr><th>Nama barang</th><th>Satuan</th><th class="angka">Modal</th><th class="angka">Jual</th><th class="angka">Untung</th><th></th></tr></thead>
        <tbody>${data.map((b) => `
          <tr>
            <td><b>${escapeHtml(b.nama)}</b><div class="keterangan">${escapeHtml(b.kategori)}</div></td>
            <td>${escapeHtml(b.satuan)}</td>
            <td class="angka">${formatRupiah(b.harga_modal)}</td>
            <td class="angka">${formatRupiah(b.harga_jual)}</td>
            <td class="angka">${formatRupiah(b.harga_jual - b.harga_modal)}<div class="keterangan">${persenUntung(b)}</div></td>
            <td class="aksi">
              <button class="btn-kecil btn-biasa riwayat-btn" data-id="${b.id}">Riwayat</button>
              <button class="btn-kecil edit-btn" data-id="${b.id}">Ubah</button>
              <button class="btn-kecil btn-hapus delete-btn" data-id="${b.id}">Hapus</button>
            </td>
          </tr>`).join('')}</tbody>
      </table></div>`;

    document.querySelectorAll('.edit-btn').forEach((btn) => {
        btn.addEventListener('click', () => openEditModal(Number((btn as HTMLButtonElement).dataset.id)));
    });
    document.querySelectorAll('.riwayat-btn').forEach((btn) => {
        btn.addEventListener('click', () => openRiwayat(Number((btn as HTMLButtonElement).dataset.id)));
    });
    document.querySelectorAll('.delete-btn').forEach((btn) => {
        btn.addEventListener('click', () => deleteData(Number((btn as HTMLButtonElement).dataset.id)));
    });
}

function openEditModal(id: number) {
    const b = semuaBarang.find((x) => x.id === id);
    if (!b) return;
    currentEditId = id;
    namaEdit.value = b.nama;
    kategoriEdit.value = b.kategori;
    satuanEdit.value = b.satuan;
    isiInputUang(modalEdit, b.harga_modal);
    isiInputUang(jualEdit, b.harga_jual);
    modalOverlay.classList.add('active');
}

function closeEditModal() {
    modalOverlay.classList.remove('active');
    currentEditId = null;
    formEdit.reset();
}

function openRiwayat(id: number) {
    const b = semuaBarang.find((x) => x.id === id);
    judulRiwayat.textContent = `Riwayat harga: ${b?.nama ?? ''}`;
    tbodyRiwayat.innerHTML = '<tr><td colspan="3">Memuat...</td></tr>';
    modalRiwayat.classList.add('active');
    loadRiwayat(id);
}

function renderRiwayat(data: RiwayatHarga[]) {
    tbodyRiwayat.innerHTML = data.length === 0
        ? '<tr><td colspan="3">Belum ada riwayat</td></tr>'
        : data.map((r) => `
          <tr>
            <td>${escapeHtml(formatTanggal(r.dicatat_pada, false))}</td>
            <td class="angka">${formatRupiah(r.harga_modal)}</td>
            <td class="angka">${formatRupiah(r.harga_jual)}</td>
          </tr>`).join('');
}

function ambilForm(nama: HTMLInputElement, kategori: HTMLInputElement, satuan: HTMLInputElement, modal: HTMLInputElement, jual: HTMLInputElement) {
    return {
        nama: nama.value.trim(),
        kategori: kategori.value.trim(),
        satuan: satuan.value.trim(),
        harga_modal: ambilAngka(modal.value),
        harga_jual: ambilAngka(jual.value),
    };
}

function cekHarga(data: { harga_modal: number; harga_jual: number }): boolean {
    if (data.harga_jual <= 0) {
        alert('Harga jual harus diisi.');
        return false;
    }
    if (data.harga_jual < data.harga_modal) {
        return confirm('Harga jual lebih kecil dari harga modal (rugi). Tetap simpan?');
    }
    return true;
}

// ==========================================
// 4. EVENT LISTENERS UTAMA
// ==========================================
[modalTambah, jualTambah, modalEdit, jualEdit].forEach(pasangInputUang);

formTambah.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = ambilForm(namaTambah, kategoriTambah, satuanTambah, modalTambah, jualTambah);
    if (!data.nama) return alert('Nama barang harus diisi!');
    if (cekHarga(data)) createData(data);
});

formEdit.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = ambilForm(namaEdit, kategoriEdit, satuanEdit, modalEdit, jualEdit);
    if (!data.nama) return alert('Nama barang harus diisi!');
    if (currentEditId === null) return alert('ID tidak ditemukan.');
    if (cekHarga(data)) updateData(currentEditId, data);
});

cari.addEventListener('input', renderData);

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
