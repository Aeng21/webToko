// ==========================================
// 1. KONFIGURASI & DEKLARASI ELEMEN DOM
// ==========================================
import { panggilApi, pesanError, escapeHtml, formatRupiah, formatTanggal, hariIni, pasangInputUang, ambilAngka } from './umum';

interface StokOpname { id: number; tanggal: string; nilai_hitung: number; perkiraan_saat_itu: number | null; catatan: string | null; }
interface Perkiraan { tanggal_opname: string | null; nilai_opname: number | null; kulakan_sejak_opname: number; hpp_sejak_opname: number; nilai_barang: number | null; }

const perkiraanSekarang = document.getElementById('perkiraanSekarang') as HTMLDivElement;
const formTambah = document.getElementById('formTambah') as HTMLFormElement;
const tanggalTambah = document.getElementById('tanggalTambah') as HTMLInputElement;
const nilaiTambah = document.getElementById('nilaiTambah') as HTMLInputElement;
const catatanTambah = document.getElementById('catatanTambah') as HTMLInputElement;
const tbody = document.getElementById('tbodyOpname') as HTMLTableSectionElement;

// ==========================================
// 2. FUNGSI API (Fetch ke Backend)
// ==========================================
async function loadData() {
    try {
        const result = await panggilApi<{ riwayat: StokOpname[]; perkiraan_sekarang: Perkiraan }>('/stok-opname');
        renderPerkiraan(result.data.perkiraan_sekarang);
        renderData(result.data.riwayat);
    } catch (error) {
        alert('Gagal memuat data: ' + pesanError(error));
    }
}

async function createData(data: { tanggal: string; nilai_hitung: number; catatan: string }) {
    try {
        await panggilApi('/stok-opname', { method: 'POST', body: data });
        alert('Stok opname tersimpan!');
        formTambah.reset();
        tanggalTambah.value = hariIni();
        loadData();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

async function deleteData(id: string) {
    if (!confirm('Yakin hapus stok opname ini?')) return;
    try {
        await panggilApi(`/stok-opname/${id}`, { method: 'DELETE' });
        loadData();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

// ==========================================
// 3. FUNGSI UI & TAMPILAN
// ==========================================
function renderPerkiraan(p: Perkiraan) {
    if (p.nilai_barang === null) {
        perkiraanSekarang.innerHTML = '<p>Belum bisa dihitung karena belum pernah stok opname. Catat hasil hitung pertama di bawah.</p>';
        return;
    }
    perkiraanSekarang.innerHTML = `
      <div class="angka-besar">${formatRupiah(p.nilai_barang)}</div>
      <div class="baris-angka"><span>Stok opname terakhir (${escapeHtml(formatTanggal(p.tanggal_opname, false))})</span><span class="nilai">${formatRupiah(p.nilai_opname)}</span></div>
      <div class="baris-angka"><span>Ditambah kulakan sejak itu</span><span class="nilai">+ ${formatRupiah(p.kulakan_sejak_opname)}</span></div>
      <div class="baris-angka"><span>Dikurangi modal barang terjual</span><span class="nilai">− ${formatRupiah(p.hpp_sejak_opname)}</span></div>`;
}

function renderData(data: StokOpname[]) {
    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Belum ada data</td></tr>';
        return;
    }
    tbody.innerHTML = data.map((o) => {
        const selisih = o.perkiraan_saat_itu === null ? null : o.nilai_hitung - o.perkiraan_saat_itu;
        return `
          <tr>
            <td>${escapeHtml(formatTanggal(o.tanggal, false))}${o.catatan ? `<br /><span class="keterangan">${escapeHtml(o.catatan)}</span>` : ''}</td>
            <td class="angka">${formatRupiah(o.nilai_hitung)}</td>
            <td class="angka">${o.perkiraan_saat_itu === null ? '- (pertama)' : formatRupiah(o.perkiraan_saat_itu)}</td>
            <td class="angka">${selisih === null ? '-' : (selisih > 0 ? '+ ' : '') + formatRupiah(selisih)}</td>
            <td><button class="btn-kecil btn-hapus delete-btn" data-id="${o.id}">Hapus</button></td>
          </tr>`;
    }).join('');

    document.querySelectorAll('.delete-btn').forEach((btn) => {
        btn.addEventListener('click', () => deleteData((btn as HTMLButtonElement).dataset.id!));
    });
}

// ==========================================
// 4. EVENT LISTENERS UTAMA
// ==========================================
pasangInputUang(nilaiTambah);

formTambah.addEventListener('submit', (e) => {
    e.preventDefault();
    const nilai = ambilAngka(nilaiTambah.value);
    if (!tanggalTambah.value || nilai <= 0) return alert('Isi tanggal dan total nilai barang!');
    createData({ tanggal: tanggalTambah.value, nilai_hitung: nilai, catatan: catatanTambah.value.trim() });
});

// ==========================================
// 5. INISIALISASI (Dijalankan Saat Halaman Dimuat)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    tanggalTambah.value = hariIni();
    tanggalTambah.max = hariIni();
    loadData();
});

export { };
