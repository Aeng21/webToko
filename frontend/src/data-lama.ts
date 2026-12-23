// ==========================================
// 1. KONFIGURASI & DEKLARASI ELEMEN DOM
// ==========================================
import { panggilApi, pesanError, escapeHtml, formatRupiah, formatTanggal, tambahHari, pasangInputUang, ambilAngka } from './umum';

interface DataLama { id: number; tanggal: string; setoran_malam: number; }

const daftarIsi = document.getElementById('daftarIsi') as HTMLDivElement;
const btnTambahBaris = document.getElementById('btnTambahBaris') as HTMLButtonElement;
const btnSimpan = document.getElementById('btnSimpan') as HTMLButtonElement;
const ringkasan = document.getElementById('ringkasan') as HTMLParagraphElement;
const tbody = document.getElementById('tbodyDataLama') as HTMLTableSectionElement;

// ==========================================
// 2. FUNGSI API (Fetch ke Backend)
// ==========================================
async function loadData() {
    try {
        const result = await panggilApi<DataLama[]>('/data-lama');
        renderData(result.data);
    } catch (error) {
        alert('Gagal memuat data: ' + pesanError(error));
    }
}

async function simpanSemua() {
    const baris = ambilIsian();
    if (baris === null) return;
    if (baris.length === 0) return alert('Belum ada baris yang diisi lengkap (tanggal dan setoran).');

    btnSimpan.disabled = true;
    try {
        const result = await panggilApi('/data-lama', { method: 'POST', body: { baris } });
        alert(result.message ?? 'Tersimpan!');
        daftarIsi.innerHTML = '';
        tambahBaris(7);
        loadData();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    } finally {
        btnSimpan.disabled = false;
    }
}

async function deleteData(id: string) {
    if (!confirm('Yakin hapus data lama ini?')) return;
    try {
        await panggilApi(`/data-lama/${id}`, { method: 'DELETE' });
        loadData();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

// ==========================================
// 3. FUNGSI UI & TAMPILAN
// ==========================================
function tambahBaris(jumlah: number) {
    for (let i = 0; i < jumlah; i++) {
        const baris = document.createElement('div');
        baris.className = 'baris-isi';
        baris.innerHTML = `
          <input type="date" class="isi-tanggal" aria-label="Tanggal" />
          <input type="text" class="isi-setoran" placeholder="Rp" aria-label="Setoran" />`;
        const inputTanggal = baris.querySelector('.isi-tanggal') as HTMLInputElement;
        pasangInputUang(baris.querySelector('.isi-setoran') as HTMLInputElement);
        inputTanggal.addEventListener('change', () => isiTanggalBerikutnya(baris));
        daftarIsi.appendChild(baris);
    }
}

// Setelah tanggal diisi, baris berikutnya yang masih kosong diisi tanggal besoknya
function isiTanggalBerikutnya(baris: HTMLElement) {
    let tanggal = (baris.querySelector('.isi-tanggal') as HTMLInputElement).value;
    let berikut = baris.nextElementSibling;
    while (tanggal && berikut) {
        const input = berikut.querySelector('.isi-tanggal') as HTMLInputElement;
        if (input.value) break;
        tanggal = tambahHari(tanggal, 1);
        input.value = tanggal;
        berikut = berikut.nextElementSibling;
    }
}

function ambilIsian(): { tanggal: string; setoran_malam: number }[] | null {
    const hasil: { tanggal: string; setoran_malam: number }[] = [];
    for (const baris of Array.from(daftarIsi.querySelectorAll('.baris-isi'))) {
        const tanggal = (baris.querySelector('.isi-tanggal') as HTMLInputElement).value;
        const teksSetoran = (baris.querySelector('.isi-setoran') as HTMLInputElement).value.trim();
        if (!teksSetoran) continue;
        if (!tanggal) {
            alert('Ada setoran yang belum diisi tanggalnya.');
            return null;
        }
        hasil.push({ tanggal, setoran_malam: ambilAngka(teksSetoran) });
    }
    return hasil;
}

function renderData(data: DataLama[]) {
    const total = data.reduce((t, d) => t + d.setoran_malam, 0);
    ringkasan.textContent = data.length ? `${data.length} hari, total setoran ${formatRupiah(total)}` : '';
    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">Belum ada data</td></tr>';
        return;
    }
    tbody.innerHTML = data.map((d) => `
      <tr>
        <td>${escapeHtml(formatTanggal(d.tanggal))}</td>
        <td class="angka">${formatRupiah(d.setoran_malam)}</td>
        <td><button class="btn-kecil btn-hapus delete-btn" data-id="${d.id}">Hapus</button></td>
      </tr>`).join('');

    document.querySelectorAll('.delete-btn').forEach((btn) => {
        btn.addEventListener('click', () => deleteData((btn as HTMLButtonElement).dataset.id!));
    });
}

// ==========================================
// 4. EVENT LISTENERS UTAMA
// ==========================================
btnTambahBaris.addEventListener('click', () => tambahBaris(7));
btnSimpan.addEventListener('click', simpanSemua);

// ==========================================
// 5. INISIALISASI (Dijalankan Saat Halaman Dimuat)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    tambahBaris(7);
    loadData();
});

export { };
