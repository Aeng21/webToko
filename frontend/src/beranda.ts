// ==========================================
// 1. KONFIGURASI & DEKLARASI ELEMEN DOM
// ==========================================
import {
    panggilApi, pesanError, escapeHtml, formatRupiah, formatTanggal, hariIni,
    pasangInputUang, isiInputUang, ambilAngka,
} from './umum';

interface Pengaturan { receh_awal_laci: number; uang_awal_ibu: number; tanggal_mulai: string; }
interface DataBeranda {
    sudah_diatur: boolean;
    hari_ini: string;
    pengaturan?: Pengaturan;
    hari_ini_sudah_ditutup?: boolean;
    penjualan_terakhir?: { tanggal: string; total: number; tunai: number; qris: number } | null;
    hari_belum_ditutup?: string[];
    utang_jatuh_tempo?: { nama: string; sisa: number; jatuh_tempo: string }[];
    total_utang?: number;
    saldo?: { laci: number; uang_di_ibu: number; qris: number };
}

const teksHariIni = document.getElementById('teksHariIni') as HTMLParagraphElement;
const pesanMuat = document.getElementById('pesanMuat') as HTMLDivElement;
const bagianAwal = document.getElementById('bagianAwal') as HTMLDivElement;
const bagianUtama = document.getElementById('bagianUtama') as HTMLDivElement;

const formAwal = document.getElementById('formAwal') as HTMLFormElement;
const recehAwal = document.getElementById('recehAwal') as HTMLInputElement;
const uangAwalIbu = document.getElementById('uangAwalIbu') as HTMLInputElement;
const tanggalMulai = document.getElementById('tanggalMulai') as HTMLInputElement;

const btnTutupHari = document.getElementById('btnTutupHari') as HTMLAnchorElement;
const kotakUtang = document.getElementById('kotakUtang') as HTMLDivElement;
const kotakBelumDitutup = document.getElementById('kotakBelumDitutup') as HTMLDivElement;
const penjualanTerakhir = document.getElementById('penjualanTerakhir') as HTMLDivElement;
const saldoLaci = document.getElementById('saldoLaci') as HTMLSpanElement;
const saldoIbu = document.getElementById('saldoIbu') as HTMLSpanElement;
const saldoQris = document.getElementById('saldoQris') as HTMLSpanElement;
const totalUtang = document.getElementById('totalUtang') as HTMLSpanElement;

const btnUbahAwal = document.getElementById('btnUbahAwal') as HTMLButtonElement;
const modalAwal = document.getElementById('modalAwal') as HTMLDivElement;
const modalClose = document.getElementById('modalClose') as HTMLButtonElement;
const btnBatalAwal = document.getElementById('btnBatalAwal') as HTMLButtonElement;
const formUbahAwal = document.getElementById('formUbahAwal') as HTMLFormElement;
const recehAwalEdit = document.getElementById('recehAwalEdit') as HTMLInputElement;
const uangAwalIbuEdit = document.getElementById('uangAwalIbuEdit') as HTMLInputElement;
const tanggalMulaiEdit = document.getElementById('tanggalMulaiEdit') as HTMLInputElement;

let pengaturanSekarang: Pengaturan | null = null;

// ==========================================
// 2. FUNGSI API (Fetch ke Backend)
// ==========================================
async function loadData() {
    try {
        const result = await panggilApi<DataBeranda>('/beranda');
        pesanMuat.classList.add('tersembunyi');
        renderData(result.data);
    } catch (error) {
        pesanMuat.className = 'pesan pesan-bahaya';
        pesanMuat.textContent = pesanError(error);
    }
}

async function simpanPengaturan(data: Pengaturan) {
    try {
        await panggilApi('/pengaturan', { method: 'PUT', body: data });
        alert('Uang awal tersimpan.');
        tutupModal();
        loadData();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

// ==========================================
// 3. FUNGSI UI & TAMPILAN
// ==========================================
function renderData(d: DataBeranda) {
    teksHariIni.textContent = formatTanggal(d.hari_ini);

    if (!d.sudah_diatur) {
        bagianAwal.classList.remove('tersembunyi');
        bagianUtama.classList.add('tersembunyi');
        tanggalMulai.value = d.hari_ini;
        return;
    }
    bagianAwal.classList.add('tersembunyi');
    bagianUtama.classList.remove('tersembunyi');
    pengaturanSekarang = d.pengaturan ?? null;

    btnTutupHari.classList.remove('tersembunyi');
    btnTutupHari.classList.toggle('sudah', Boolean(d.hari_ini_sudah_ditutup));
    btnTutupHari.textContent = d.hari_ini_sudah_ditutup ? '✅ Hari ini sudah ditutup (lihat / ubah)' : '🌙 Tutup hari ini';

    // Utang yang jatuh tempo (3 hari lagi atau sudah lewat)
    const utang = d.utang_jatuh_tempo ?? [];
    kotakUtang.innerHTML = utang.length === 0 ? '' : `
        <div class="pesan pesan-bahaya">
          ⚠️ Utang yang harus segera dibayar:
          ${utang.map((u) => `<div>• ${escapeHtml(u.nama)}: ${formatRupiah(u.sisa)}, jatuh tempo ${escapeHtml(formatTanggal(u.jatuh_tempo))}${u.jatuh_tempo < d.hari_ini ? ' <u>(SUDAH LEWAT)</u>' : ''}</div>`).join('')}
        </div>`;

    // Hari yang belum ditutup
    const belum = d.hari_belum_ditutup ?? [];
    kotakBelumDitutup.innerHTML = belum.length === 0 ? '' : `
        <div class="pesan pesan-peringatan">
          Ada hari yang belum ditutup. Tekan tanggalnya untuk mengisi. Kalau toko libur, abaikan saja.
          <div class="daftar-hari">
            ${belum.map((t) => `<a class="tombol" href="tutup-hari.html?tanggal=${escapeHtml(t)}">${escapeHtml(formatTanggal(t))}</a>`).join('')}
          </div>
        </div>`;

    const p = d.penjualan_terakhir;
    penjualanTerakhir.innerHTML = p
        ? `<p>${escapeHtml(formatTanggal(p.tanggal))}</p>
           <div class="angka-besar">${formatRupiah(p.total)}</div>
           <p class="keterangan">Tunai ${formatRupiah(p.tunai)} + QRIS ${formatRupiah(p.qris)}</p>`
        : '<p>Belum ada hari yang ditutup.</p>';

    saldoLaci.textContent = formatRupiah(d.saldo?.laci);
    saldoIbu.textContent = formatRupiah(d.saldo?.uang_di_ibu);
    saldoQris.textContent = formatRupiah(d.saldo?.qris);
    totalUtang.textContent = formatRupiah(d.total_utang);
}

function bukaModal() {
    if (pengaturanSekarang) {
        isiInputUang(recehAwalEdit, pengaturanSekarang.receh_awal_laci);
        isiInputUang(uangAwalIbuEdit, pengaturanSekarang.uang_awal_ibu);
        tanggalMulaiEdit.value = pengaturanSekarang.tanggal_mulai;
    }
    modalAwal.classList.add('active');
}

function tutupModal() {
    modalAwal.classList.remove('active');
}

// ==========================================
// 4. EVENT LISTENERS UTAMA
// ==========================================
[recehAwal, uangAwalIbu, recehAwalEdit, uangAwalIbuEdit].forEach(pasangInputUang);

formAwal.addEventListener('submit', (e) => {
    e.preventDefault();
    simpanPengaturan({
        receh_awal_laci: ambilAngka(recehAwal.value),
        uang_awal_ibu: ambilAngka(uangAwalIbu.value),
        tanggal_mulai: tanggalMulai.value,
    });
});

formUbahAwal.addEventListener('submit', (e) => {
    e.preventDefault();
    simpanPengaturan({
        receh_awal_laci: ambilAngka(recehAwalEdit.value),
        uang_awal_ibu: ambilAngka(uangAwalIbuEdit.value),
        tanggal_mulai: tanggalMulaiEdit.value,
    });
});

btnUbahAwal.addEventListener('click', bukaModal);
modalClose.addEventListener('click', tutupModal);
btnBatalAwal.addEventListener('click', tutupModal);
modalAwal.addEventListener('click', (e) => {
    if (e.target === modalAwal) tutupModal();
});

// ==========================================
// 5. INISIALISASI (Dijalankan Saat Halaman Dimuat)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    teksHariIni.textContent = formatTanggal(hariIni());
    loadData();
});

export { };
