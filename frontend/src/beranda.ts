// ==========================================
// 1. KONFIGURASI & DEKLARASI ELEMEN DOM
// ==========================================
import {
    panggilApi, pesanError, escapeHtml, formatRupiah, formatTanggal, hariIni, tambahHari,
    pasangInputUang, isiInputUang, ambilAngka,
} from './umum';
import { ikon } from './layout';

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
interface PerHari { tanggal: string; penjualan_total: number; }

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
const kotakAman = document.getElementById('kotakAman') as HTMLDivElement;
const penjualanTerakhir = document.getElementById('penjualanTerakhir') as HTMLDivElement;
const grafikPenjualan = document.getElementById('grafikPenjualan') as HTMLDivElement;
const saldoLaci = document.getElementById('saldoLaci') as HTMLElement;
const saldoIbu = document.getElementById('saldoIbu') as HTMLElement;
const saldoQris = document.getElementById('saldoQris') as HTMLElement;
const totalUtang = document.getElementById('totalUtang') as HTMLElement;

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
        if (result.data.sudah_diatur) loadGrafik(result.data.hari_ini);
    } catch (error) {
        pesanMuat.className = 'pesan pesan-bahaya';
        pesanMuat.textContent = pesanError(error);
    }
}

async function loadGrafik(hari: string) {
    const dari = tambahHari(hari, -6);
    try {
        const result = await panggilApi<{ per_hari: PerHari[] }>(`/laporan?dari=${dari}&sampai=${hari}`);
        renderGrafik(dari, result.data.per_hari);
    } catch (error) {
        grafikPenjualan.innerHTML = `<p class="keterangan">${escapeHtml(pesanError(error))}</p>`;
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
function ringkasRupiah(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
    if (n >= 1_000) return `${Math.round(n / 1_000)} rb`;
    return String(n);
}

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

    btnTutupHari.textContent = d.hari_ini_sudah_ditutup ? 'Lihat tutup hari ini' : 'Tutup hari ini';

    const p = d.penjualan_terakhir;
    penjualanTerakhir.innerHTML = `
      <div class="judul-stat">Penjualan terakhir</div>
      <div class="nilai-stat">${p ? formatRupiah(p.total) : '-'}</div>
      <div class="sub-stat">${p ? escapeHtml(formatTanggal(p.tanggal)) : 'Belum ada hari yang ditutup'}</div>`;

    saldoLaci.textContent = formatRupiah(d.saldo?.laci);
    saldoIbu.textContent = formatRupiah(d.saldo?.uang_di_ibu);
    saldoQris.textContent = formatRupiah(d.saldo?.qris);
    totalUtang.textContent = formatRupiah(d.total_utang);

    const utang = d.utang_jatuh_tempo ?? [];
    kotakUtang.innerHTML = utang.length === 0 ? '' : `
        <div class="pesan pesan-bahaya">
          <b>Utang harus segera dibayar</b>
          ${utang.map((u) => `<div>${escapeHtml(u.nama)}: ${formatRupiah(u.sisa)}, jatuh tempo ${escapeHtml(formatTanggal(u.jatuh_tempo, false))}${u.jatuh_tempo < d.hari_ini ? ' <b>(sudah lewat)</b>' : ''}</div>`).join('')}
        </div>`;

    const belum = d.hari_belum_ditutup ?? [];
    kotakBelumDitutup.innerHTML = belum.length === 0 ? '' : `
        <div class="pesan pesan-peringatan">
          <b>${belum.length} hari belum ditutup.</b> Pilih tanggal untuk mengisi. Kalau toko libur, abaikan.
          <div class="daftar-hari">
            ${belum.map((t) => `<a class="tombol" href="tutup-hari.html?tanggal=${escapeHtml(t)}">${escapeHtml(formatTanggal(t, false))}</a>`).join('')}
          </div>
        </div>`;

    kotakAman.classList.toggle('tersembunyi', utang.length > 0 || belum.length > 0);
}

function renderGrafik(dari: string, perHari: PerHari[]) {
    const peta = new Map(perHari.map((p) => [p.tanggal, p.penjualan_total]));
    const hari = Array.from({ length: 7 }, (_, i) => tambahHari(dari, i));
    const maks = Math.max(1, ...hari.map((t) => peta.get(t) ?? 0));
    const NAMA = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

    grafikPenjualan.innerHTML = hari.map((t) => {
        const nilai = peta.get(t);
        const tinggi = nilai ? Math.max(3, Math.round((Math.max(nilai, 0) / maks) * 100)) : 2;
        const namaHari = NAMA[new Date(`${t}T00:00:00Z`).getUTCDay()];
        return `
          <a class="batang" href="tutup-hari.html?tanggal=${t}" title="${escapeHtml(formatTanggal(t))}: ${nilai === undefined ? 'belum ditutup' : formatRupiah(nilai)}" style="text-decoration:none">
            <span class="nilai-batang">${nilai === undefined ? '' : ringkasRupiah(nilai)}</span>
            <span class="isi-batang${nilai === undefined ? ' kosong' : ''}" style="height:${tinggi}%"></span>
            <span class="label-batang">${namaHari} ${Number(t.slice(8))}</span>
          </a>`;
    }).join('');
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
    (document.getElementById('ikonPenjualan') as HTMLElement).innerHTML = ikon('laporan', 22);
    (document.getElementById('ikonIbu') as HTMLElement).innerHTML = ikon('beranda', 22);
    (document.getElementById('ikonLaci') as HTMLElement).innerHTML = ikon('toko', 22);
    (document.getElementById('ikonUtang') as HTMLElement).innerHTML = ikon('supplier', 22);
    loadData();
});

export { };
