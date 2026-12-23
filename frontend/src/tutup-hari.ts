// ==========================================
// 1. KONFIGURASI & DEKLARASI ELEMEN DOM
// ==========================================
import {
    panggilApi, pesanError, escapeHtml, formatRupiah, formatTanggal, hariIni,
    pasangInputUang, isiInputUang, ambilAngka, NAMA_JENIS, NAMA_DARI,
} from './umum';

interface UangKeluar {
    id: number;
    jenis: string;
    dari_kantong: string;
    jumlah: number;
    supplier_nama: string | null;
    jatuh_tempo: string | null;
    catatan: string | null;
    foto_nota: string | null;
    rincian?: { barang_nama: string; subtotal: number }[];
}
interface TutupTersimpan { uang_dibawa_pagi: number; setoran_malam: number; receh_ditinggal: number; qris: number; data_lama: number; }
interface DataTutupHari { tanggal: string; tersimpan: TutupTersimpan | null; receh_kemarin: number; uang_keluar: UangKeluar[]; }
interface HasilHitung {
    laci_awal: number; laci_akhir: number; keluar_dari_laci: number; retur: number;
    penjualan_tunai: number; qris: number; penjualan_total: number; peringatan: string | null; receh_kemarin: number;
}
interface Pilihan { id: number; nama: string; }

const inputTanggal = document.getElementById('tanggal') as HTMLInputElement;
const statusHari = document.getElementById('statusHari') as HTMLDivElement;
const recehKemarin = document.getElementById('recehKemarin') as HTMLElement;
const bawaPagi = document.getElementById('bawaPagi') as HTMLInputElement;
const daftarKeluar = document.getElementById('daftarKeluar') as HTMLDivElement;
const totalKeluar = document.getElementById('totalKeluar') as HTMLDivElement;
const btnTambahKeluar = document.getElementById('btnTambahKeluar') as HTMLButtonElement;
const setoranMalam = document.getElementById('setoranMalam') as HTMLInputElement;
const recehDitinggal = document.getElementById('recehDitinggal') as HTMLInputElement;
const qris = document.getElementById('qris') as HTMLInputElement;
const kotakPeringatan = document.getElementById('kotakPeringatan') as HTMLDivElement;
const angkaPenjualan = document.getElementById('angkaPenjualan') as HTMLDivElement;
const rincianHitung = document.getElementById('rincianHitung') as HTMLDivElement;
const btnSimpan = document.getElementById('btnSimpan') as HTMLButtonElement;
const bilahPenjualan = document.getElementById('bilahPenjualan') as HTMLElement;

const modalKeluar = document.getElementById('modalKeluar') as HTMLDivElement;
const modalClose = document.getElementById('modalClose') as HTMLButtonElement;
const formKeluar = document.getElementById('formKeluar') as HTMLFormElement;
const pilihanJenis = document.getElementById('pilihanJenis') as HTMLDivElement;
const jumlahKeluar = document.getElementById('jumlahKeluar') as HTMLInputElement;
const grupDari = document.getElementById('grupDari') as HTMLDivElement;
const pilihanDari = document.getElementById('pilihanDari') as HTMLDivElement;
const grupSupplier = document.getElementById('grupSupplier') as HTMLDivElement;
const labelSupplier = document.getElementById('labelSupplier') as HTMLLabelElement;
const supplierKeluar = document.getElementById('supplierKeluar') as HTMLSelectElement;
const btnSupplierBaru = document.getElementById('btnSupplierBaru') as HTMLButtonElement;
const grupJatuhTempo = document.getElementById('grupJatuhTempo') as HTMLDivElement;
const jatuhTempo = document.getElementById('jatuhTempo') as HTMLInputElement;
const catatanKeluar = document.getElementById('catatanKeluar') as HTMLInputElement;
const fotoNota = document.getElementById('fotoNota') as HTMLInputElement;
const grupRincian = document.getElementById('grupRincian') as HTMLDetailsElement;
const daftarRincian = document.getElementById('daftarRincian') as HTMLDivElement;
const btnTambahRincian = document.getElementById('btnTambahRincian') as HTMLButtonElement;
const btnBatalKeluar = document.getElementById('btnBatalKeluar') as HTMLButtonElement;
const btnSimpanKeluar = document.getElementById('btnSimpanKeluar') as HTMLButtonElement;

let jenisDipilih: string | null = null;
let dariDipilih: string | null = null;
let daftarSupplier: Pilihan[] = [];
let daftarBarang: Pilihan[] = [];
let sudahDiisiSetoran = false;
let timerHitung: number | undefined;

// ==========================================
// 2. FUNGSI API (Fetch ke Backend)
// ==========================================
async function loadData() {
    try {
        const result = await panggilApi<DataTutupHari>(`/tutup-hari/${inputTanggal.value}`);
        renderHari(result.data);
        hitungPratinjau();
    } catch (error) {
        alert('Gagal memuat data: ' + pesanError(error));
    }
}

async function loadUangKeluar() {
    try {
        const result = await panggilApi<UangKeluar[]>(`/kejadian?tanggal=${inputTanggal.value}`);
        renderUangKeluar(result.data);
        hitungPratinjau();
    } catch (error) {
        alert('Gagal memuat uang keluar: ' + pesanError(error));
    }
}

async function loadPilihan() {
    try {
        const [s, b] = await Promise.all([
            panggilApi<Pilihan[]>('/supplier'),
            panggilApi<Pilihan[]>('/barang'),
        ]);
        daftarSupplier = s.data;
        daftarBarang = b.data;
        renderPilihanSupplier();
    } catch (error) {
        console.error(error);
    }
}

async function hitungPratinjau() {
    if (!sudahDiisiSetoran) {
        angkaPenjualan.textContent = '-';
        bilahPenjualan.textContent = 'isi setoran dulu';
        kotakPeringatan.innerHTML = '<p>Isi setoran malam dulu, nanti penjualan langsung muncul di sini.</p>';
        rincianHitung.innerHTML = '';
        return;
    }
    try {
        const result = await panggilApi<HasilHitung>(`/tutup-hari/${inputTanggal.value}/hitung`, {
            method: 'POST',
            body: ambilIsian(),
        });
        renderHasil(result.data);
    } catch (error) {
        kotakPeringatan.innerHTML = `<div class="pesan pesan-bahaya">${escapeHtml(pesanError(error))}</div>`;
    }
}

async function simpanTutupHari() {
    if (!sudahDiisiSetoran) {
        alert('Isi dulu uang setoran malam.');
        setoranMalam.focus();
        return;
    }
    btnSimpan.disabled = true;
    try {
        const result = await panggilApi<HasilHitung>(`/tutup-hari/${inputTanggal.value}`, { method: 'PUT', body: ambilIsian() });
        renderHasil(result.data);
        statusHari.innerHTML = '<div class="pesan pesan-oke">Sudah ditutup. Angka masih bisa diubah lalu disimpan lagi.</div>';
        alert(`Tersimpan!\nPenjualan ${formatTanggal(inputTanggal.value)}:\n${formatRupiah(result.data.penjualan_total)}`);
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    } finally {
        btnSimpan.disabled = false;
    }
}

async function simpanUangKeluar() {
    if (!jenisDipilih) return alert('Pilih dulu uang keluar untuk apa.');
    const jumlah = ambilAngka(jumlahKeluar.value);
    if (jumlah <= 0) return alert('Isi jumlah uangnya.');
    const perluDari = jenisDipilih !== 'KULAKAN_UTANG' && jenisDipilih !== 'RETUR';
    if (perluDari && !dariDipilih) return alert('Pilih uangnya diambil dari laci atau dari uang di rumah.');
    const perluSupplier = jenisDipilih === 'KULAKAN_UTANG' || jenisDipilih === 'BAYAR_UTANG';
    if (perluSupplier && !supplierKeluar.value) return alert('Pilih tokonya. Kalau belum ada, tekan "+ Baru".');

    const fd = new FormData();
    fd.append('tanggal', inputTanggal.value);
    fd.append('jenis', jenisDipilih);
    fd.append('jumlah', String(jumlah));
    if (perluDari && dariDipilih) fd.append('dari', dariDipilih);
    if (supplierKeluar.value) fd.append('supplier_id', supplierKeluar.value);
    if (jatuhTempo.value) fd.append('jatuh_tempo', jatuhTempo.value);
    if (catatanKeluar.value.trim()) fd.append('catatan', catatanKeluar.value.trim());
    if (fotoNota.files && fotoNota.files[0]) fd.append('foto_nota', fotoNota.files[0]);
    const rincian = ambilRincian();
    if (rincian.length) fd.append('rincian', JSON.stringify(rincian));

    btnSimpanKeluar.disabled = true;
    try {
        await panggilApi('/kejadian', { method: 'POST', body: fd });
        tutupModal();
        loadUangKeluar();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    } finally {
        btnSimpanKeluar.disabled = false;
    }
}

async function hapusUangKeluar(id: string) {
    if (!confirm('Yakin hapus uang keluar ini?')) return;
    try {
        await panggilApi(`/kejadian/${id}`, { method: 'DELETE' });
        loadUangKeluar();
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

async function tambahSupplierBaru() {
    const nama = prompt('Nama toko / supplier baru:');
    if (!nama || !nama.trim()) return;
    try {
        const result = await panggilApi<{ id: number }>('/supplier', { method: 'POST', body: { nama: nama.trim(), utang_awal: 0 } });
        await loadPilihan();
        supplierKeluar.value = String(result.data.id);
    } catch (error) {
        alert('Gagal: ' + pesanError(error));
    }
}

// ==========================================
// 3. FUNGSI UI & TAMPILAN
// ==========================================
function ambilIsian() {
    return {
        uang_dibawa_pagi: ambilAngka(bawaPagi.value),
        setoran_malam: ambilAngka(setoranMalam.value),
        receh_ditinggal: ambilAngka(recehDitinggal.value),
        qris: ambilAngka(qris.value),
    };
}

function renderHari(d: DataTutupHari) {
    recehKemarin.textContent = formatRupiah(d.receh_kemarin);
    const t = d.tersimpan;

    if (t && t.data_lama) {
        statusHari.innerHTML = '<div class="pesan pesan-peringatan">Tanggal ini diisi sebagai Data Lama (hanya setoran). Hapus dulu di menu Data Lama kalau mau diisi lengkap.</div>';
    } else if (t) {
        statusHari.innerHTML = '<div class="pesan pesan-oke">Sudah ditutup. Angka masih bisa diubah lalu disimpan lagi.</div>';
    } else {
        statusHari.innerHTML = '<div class="pesan pesan-peringatan">Belum ditutup.</div>';
    }

    if (t && !t.data_lama) {
        isiInputUang(bawaPagi, t.uang_dibawa_pagi);
        isiInputUang(setoranMalam, t.setoran_malam);
        isiInputUang(recehDitinggal, t.receh_ditinggal);
        isiInputUang(qris, t.qris || null);
        sudahDiisiSetoran = true;
    } else {
        bawaPagi.value = '';
        setoranMalam.value = '';
        isiInputUang(recehDitinggal, d.receh_kemarin);
        qris.value = '';
        sudahDiisiSetoran = false;
    }
    renderUangKeluar(d.uang_keluar);
}

function renderUangKeluar(daftar: UangKeluar[]) {
    if (daftar.length === 0) {
        daftarKeluar.innerHTML = '<p class="keterangan">Belum ada uang keluar. Kalau memang tidak ada, lewati saja.</p>';
        totalKeluar.innerHTML = '';
        return;
    }
    const total = daftar.reduce((t, k) => t + k.jumlah, 0);
    daftarKeluar.innerHTML = `
      <div class="tabel-wrap">
        <table>
          <thead><tr><th>Untuk</th><th>Keterangan</th><th class="angka">Jumlah</th><th></th></tr></thead>
          <tbody>
            ${daftar.map((k) => {
                const ket = [
                    NAMA_DARI[k.dari_kantong] ?? '',
                    k.supplier_nama ?? '',
                    k.jatuh_tempo ? 'bayar paling lambat ' + formatTanggal(k.jatuh_tempo, false) : '',
                    k.catatan ?? '',
                    k.rincian && k.rincian.length ? 'rincian: ' + k.rincian.map((r) => `${r.barang_nama} ${formatRupiah(r.subtotal)}`).join(', ') : '',
                ].filter(Boolean).map(escapeHtml).join('<br />');
                return `
                  <tr class="item-keluar">
                    <td><b>${escapeHtml(NAMA_JENIS[k.jenis] ?? k.jenis)}</b></td>
                    <td class="keterangan">${ket}${k.foto_nota ? `<br /><a href="/uploads/${escapeHtml(k.foto_nota)}" target="_blank" rel="noopener">Lihat foto nota</a>` : ''}</td>
                    <td class="angka">${formatRupiah(k.jumlah)}</td>
                    <td class="aksi"><button type="button" class="btn-hapus btn-kecil hapus-keluar" data-id="${k.id}">Hapus</button></td>
                  </tr>`;
            }).join('')}
            <tr class="baris-total"><td colspan="2">Total uang keluar</td><td class="angka">${formatRupiah(total)}</td><td></td></tr>
          </tbody>
        </table>
      </div>`;
    totalKeluar.innerHTML = '';

    document.querySelectorAll('.hapus-keluar').forEach((btn) => {
        btn.addEventListener('click', () => hapusUangKeluar((btn as HTMLButtonElement).dataset.id!));
    });
}

function renderHasil(h: HasilHitung) {
    angkaPenjualan.textContent = formatRupiah(h.penjualan_total);
    bilahPenjualan.textContent = formatRupiah(h.penjualan_total);
    kotakPeringatan.innerHTML = h.peringatan ? `<div class="pesan pesan-bahaya">⚠️ ${escapeHtml(h.peringatan)}</div>` : '';
    rincianHitung.innerHTML = `
      <div class="baris-angka"><span>Laci pagi (receh kemarin ${formatRupiah(h.receh_kemarin)} + dibawa pagi)</span><span class="nilai">${formatRupiah(h.laci_awal)}</span></div>
      <div class="baris-angka"><span>Laci malam (setoran + receh ditinggal)</span><span class="nilai">${formatRupiah(h.laci_akhir)}</span></div>
      <div class="baris-angka"><span>Ditambah uang keluar dari laci</span><span class="nilai">+ ${formatRupiah(h.keluar_dari_laci)}</span></div>
      <div class="baris-angka"><span><b>Penjualan tunai</b> = malam − pagi + uang keluar</span><span class="nilai">${formatRupiah(h.penjualan_tunai)}</span></div>
      <div class="baris-angka"><span>Ditambah QRIS</span><span class="nilai">+ ${formatRupiah(h.qris)}</span></div>
      <div class="baris-angka"><span><b>Penjualan hari ini</b></span><span class="nilai">${formatRupiah(h.penjualan_total)}</span></div>
      ${h.retur > 0 ? `<p class="keterangan">Retur ${formatRupiah(h.retur)} tidak ditambahkan, karena memang mengurangi penjualan.</p>` : ''}
      <p class="keterangan">Uang keluar dari uang di rumah dan kulakan utang tidak ikut dihitung, karena tidak mengambil uang laci.</p>`;
}

function renderPilihanSupplier() {
    const dipilih = supplierKeluar.value;
    supplierKeluar.innerHTML = '<option value="">-- pilih toko --</option>' +
        daftarSupplier.map((s) => `<option value="${s.id}">${escapeHtml(s.nama)}</option>`).join('');
    supplierKeluar.value = dipilih;
}

function pilihJenis(jenis: string) {
    jenisDipilih = jenis;
    pilihanJenis.querySelectorAll('button').forEach((b) => b.classList.toggle('aktif', b.dataset.jenis === jenis));

    const isKulakan = jenis === 'KULAKAN_TUNAI' || jenis === 'KULAKAN_UTANG';
    grupDari.classList.toggle('tersembunyi', jenis === 'KULAKAN_UTANG' || jenis === 'RETUR');
    grupSupplier.classList.toggle('tersembunyi', !(isKulakan || jenis === 'BAYAR_UTANG'));
    labelSupplier.textContent = jenis === 'KULAKAN_TUNAI' ? 'Toko / supplier (tidak wajib)' : 'Toko / supplier';
    grupJatuhTempo.classList.toggle('tersembunyi', jenis !== 'KULAKAN_UTANG');
    grupRincian.classList.toggle('tersembunyi', !isKulakan);
}

function pilihDari(dari: string) {
    dariDipilih = dari;
    pilihanDari.querySelectorAll('button').forEach((b) => b.classList.toggle('aktif', b.dataset.dari === dari));
}

function tambahBarisRincian() {
    if (daftarBarang.length === 0) {
        alert('Daftar barang masih kosong. Isi dulu di menu Barang & Harga.');
        return;
    }
    const baris = document.createElement('div');
    baris.className = 'baris-rincian';
    baris.innerHTML = `
      <select class="rincian-barang" aria-label="Barang">
        <option value="">-- barang --</option>
        ${daftarBarang.map((b) => `<option value="${b.id}">${escapeHtml(b.nama)}</option>`).join('')}
      </select>
      <input type="text" class="rincian-harga" placeholder="Rp" aria-label="Harga total" />
      <button type="button" class="btn-hapus" aria-label="Hapus baris">✕</button>`;
    pasangInputUang(baris.querySelector('.rincian-harga') as HTMLInputElement);
    (baris.querySelector('button') as HTMLButtonElement).addEventListener('click', () => baris.remove());
    daftarRincian.appendChild(baris);
}

function ambilRincian(): { barang_id: number; subtotal: number }[] {
    const isKulakan = jenisDipilih === 'KULAKAN_TUNAI' || jenisDipilih === 'KULAKAN_UTANG';
    if (!isKulakan) return [];
    return Array.from(daftarRincian.querySelectorAll('.baris-rincian'))
        .map((baris) => ({
            barang_id: Number((baris.querySelector('.rincian-barang') as HTMLSelectElement).value),
            subtotal: ambilAngka((baris.querySelector('.rincian-harga') as HTMLInputElement).value),
        }))
        .filter((r) => r.barang_id > 0 && r.subtotal > 0);
}

function bukaModal() {
    formKeluar.reset();
    jenisDipilih = null;
    dariDipilih = null;
    pilihanJenis.querySelectorAll('button').forEach((b) => b.classList.remove('aktif'));
    pilihanDari.querySelectorAll('button').forEach((b) => b.classList.remove('aktif'));
    [grupSupplier, grupJatuhTempo, grupRincian].forEach((g) => g.classList.add('tersembunyi'));
    grupDari.classList.remove('tersembunyi');
    grupRincian.open = false;
    daftarRincian.innerHTML = '';
    modalKeluar.classList.add('active');
}

function tutupModal() {
    modalKeluar.classList.remove('active');
}

function jadwalkanHitung() {
    window.clearTimeout(timerHitung);
    timerHitung = window.setTimeout(hitungPratinjau, 400);
}

// ==========================================
// 4. EVENT LISTENERS UTAMA
// ==========================================
[bawaPagi, setoranMalam, recehDitinggal, qris, jumlahKeluar].forEach(pasangInputUang);

[bawaPagi, recehDitinggal, qris].forEach((input) => input.addEventListener('input', jadwalkanHitung));
setoranMalam.addEventListener('input', () => {
    sudahDiisiSetoran = setoranMalam.value.trim() !== '';
    jadwalkanHitung();
});

inputTanggal.addEventListener('change', () => {
    if (!inputTanggal.value) return;
    history.replaceState(null, '', `?tanggal=${inputTanggal.value}`);
    loadData();
});

btnTambahKeluar.addEventListener('click', bukaModal);
pilihanJenis.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => pilihJenis(b.dataset.jenis!)));
pilihanDari.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => pilihDari(b.dataset.dari!)));
btnSupplierBaru.addEventListener('click', tambahSupplierBaru);
btnTambahRincian.addEventListener('click', tambahBarisRincian);

formKeluar.addEventListener('submit', (e) => {
    e.preventDefault();
    simpanUangKeluar();
});

btnSimpan.addEventListener('click', simpanTutupHari);
(document.getElementById('btnSimpanBilah') as HTMLButtonElement).addEventListener('click', simpanTutupHari);
modalClose.addEventListener('click', tutupModal);
btnBatalKeluar.addEventListener('click', tutupModal);
modalKeluar.addEventListener('click', (e) => {
    if (e.target === modalKeluar) tutupModal();
});

// ==========================================
// 5. INISIALISASI (Dijalankan Saat Halaman Dimuat)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    const dariUrl = new URLSearchParams(location.search).get('tanggal');
    inputTanggal.value = dariUrl && /^\d{4}-\d{2}-\d{2}$/.test(dariUrl) ? dariUrl : hariIni();
    inputTanggal.max = hariIni();
    loadPilihan();
    loadData();
});

export { };
