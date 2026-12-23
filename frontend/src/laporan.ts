// ==========================================
// 1. KONFIGURASI & DEKLARASI ELEMEN DOM
// ==========================================
import { panggilApi, pesanError, escapeHtml, formatRupiah, formatTanggal, hariIni, tambahHari } from './umum';

interface Laporan {
    dari: string;
    sampai: string;
    jumlah_hari_ditutup: number;
    penjualan: { tunai: number; qris: number; total: number };
    per_hari: { tanggal: string; penjualan_tunai: number; qris: number; penjualan_total: number; peringatan: string | null }[];
    uang_keluar: { kulakan_tunai: number; kulakan_utang: number; bayar_utang: number; biaya_toko: number; prive: number; retur: number };
    uang_jadi_barang: number;
    saldo: { laci: number; uang_di_ibu: number; qris: number };
    utang: { total: number; per_supplier: { nama: string; sisa: number; jatuh_tempo_terdekat: string | null }[] };
    margin: { margin: number; margin_persen: number; metode: string; keterangan: string };
    laba: { penjualan: number; hpp: number; laba_kotor: number; biaya_toko: number; laba_bersih: number; prive: number } | null;
    nilai_barang: { tanggal_opname: string | null; nilai_opname: number | null; kulakan_sejak_opname: number; hpp_sejak_opname: number; nilai_barang: number | null };
    data_lama: { jumlah_hari: number; total_setoran: number };
    hari_belum_ditutup: string[];
}

const pilihanPeriode = document.getElementById('pilihanPeriode') as HTMLDivElement;
const formRentang = document.getElementById('formRentang') as HTMLFormElement;
const inputDari = document.getElementById('dari') as HTMLInputElement;
const inputSampai = document.getElementById('sampai') as HTMLInputElement;
const judulPeriode = document.getElementById('judulPeriode') as HTMLHeadingElement;
const isiLaporan = document.getElementById('isiLaporan') as HTMLDivElement;
const btnCetak = document.getElementById('btnCetak') as HTMLButtonElement;

// ==========================================
// 2. FUNGSI API (Fetch ke Backend)
// ==========================================
async function loadData() {
    if (!inputDari.value || !inputSampai.value) return;
    if (inputDari.value > inputSampai.value) {
        alert('Tanggal "dari" harus sebelum tanggal "sampai".');
        return;
    }
    isiLaporan.innerHTML = '<p>Memuat...</p>';
    try {
        const result = await panggilApi<Laporan>(`/laporan?dari=${inputDari.value}&sampai=${inputSampai.value}`);
        renderLaporan(result.data);
    } catch (error) {
        isiLaporan.innerHTML = `<div class="pesan pesan-bahaya">${escapeHtml(pesanError(error))}</div>`;
    }
}

// ==========================================
// 3. FUNGSI UI & TAMPILAN
// ==========================================
function baris(label: string, nilai: string, kelas = ''): string {
    return `<div class="baris-angka ${kelas}"><span>${label}</span><span class="nilai">${nilai}</span></div>`;
}

function stat(judul: string, nilai: string, sub: string, label: string): string {
    return `
      <div class="kartu">
        <div class="kartu-kepala" style="margin-bottom:6px"><span class="keterangan">${judul}</span>${label}</div>
        <div class="angka-besar" style="font-size:1.6rem">${nilai}</div>
        <div class="keterangan">${sub}</div>
      </div>`;
}

function kartu(judul: string, label: string, isi: string): string {
    return `<div class="kartu"><div class="kartu-kepala"><h2>${judul}</h2>${label}</div>${isi}</div>`;
}

function renderLaporan(d: Laporan) {
    judulPeriode.textContent = `${formatTanggal(d.dari, false)} – ${formatTanggal(d.sampai, false)}`;
    const k = d.uang_keluar;
    const totalKeluar = k.kulakan_tunai + k.bayar_utang + k.biaya_toko + k.prive + k.retur;
    const PASTI = '<span class="label-pasti">Pasti</span>';
    const KIRA = '<span class="label-perkiraan">Perkiraan</span>';
    let html = '';

    if (d.hari_belum_ditutup.length) {
        html += `<div class="pesan pesan-peringatan">Ada uang keluar di hari yang belum ditutup, jadi penjualannya belum terhitung:
          ${d.hari_belum_ditutup.map((t) => `<a href="tutup-hari.html?tanggal=${escapeHtml(t)}">${escapeHtml(formatTanggal(t, false))}</a>`).join(', ')}</div>`;
    }

    // Baris kartu angka
    html += `<div class="grid grid-4 mb">
      ${stat('Penjualan', formatRupiah(d.penjualan.total), `${d.jumlah_hari_ditutup} hari ditutup${d.jumlah_hari_ditutup ? ', rata-rata ' + formatRupiah(d.penjualan.total / d.jumlah_hari_ditutup) : ''}`, PASTI)}
      ${stat('Uang keluar', formatRupiah(totalKeluar), 'tanpa kulakan utang', PASTI)}
      ${stat('Untung bersih', d.laba ? formatRupiah(d.laba.laba_bersih) : '-', d.laba ? `margin rata-rata ${d.margin.margin_persen}%` : 'isi harga barang dulu', KIRA)}
      ${stat('Sisa utang', formatRupiah(d.utang.total), 'ke semua supplier, sekarang', PASTI)}
    </div>`;

    // Kolom rincian
    const kiri: string[] = [];
    const kanan: string[] = [];

    kiri.push(kartu('Uang masuk', PASTI, `
        ${baris('Tunai', formatRupiah(d.penjualan.tunai))}
        ${baris('QRIS', formatRupiah(d.penjualan.qris))}
        ${baris('Total penjualan', formatRupiah(d.penjualan.total), 'baris-total')}`));

    kiri.push(kartu('Uang keluar', PASTI, `
        ${baris('Kulakan bayar tunai', formatRupiah(k.kulakan_tunai))}
        ${baris('Bayar utang ke supplier', formatRupiah(k.bayar_utang))}
        ${baris('Biaya toko', formatRupiah(k.biaya_toko))}
        ${baris('Makan / rokok / pribadi', formatRupiah(k.prive))}
        ${baris('Retur ke pembeli', formatRupiah(k.retur))}
        ${baris('Total uang keluar', formatRupiah(totalKeluar), 'baris-total')}
        <p class="keterangan" style="margin-top:8px">Kulakan utang ${formatRupiah(k.kulakan_utang)} tidak termasuk, karena uangnya belum keluar.</p>`));

    kiri.push(kartu('Uang yang jadi barang', PASTI, `
        ${baris('Kulakan bayar tunai', formatRupiah(k.kulakan_tunai))}
        ${baris('Kulakan utang', formatRupiah(k.kulakan_utang))}
        ${baris('Total', formatRupiah(d.uang_jadi_barang), 'baris-total')}
        <p class="keterangan" style="margin-top:8px">Kulakan bukan rugi. Uangnya berubah jadi barang dagangan.</p>`));

    if (d.laba) {
        const l = d.laba;
        kanan.push(kartu('Untung', KIRA, `
            ${baris('Penjualan', formatRupiah(l.penjualan))}
            ${baris(`Modal barang terjual (${Math.round((100 - d.margin.margin_persen) * 10) / 10}%)`, '− ' + formatRupiah(l.hpp))}
            ${baris(`Untung kotor (${d.margin.margin_persen}%)`, formatRupiah(l.laba_kotor), 'baris-total')}
            ${baris('Biaya toko', '− ' + formatRupiah(l.biaya_toko))}
            ${baris('Untung bersih', formatRupiah(l.laba_bersih), 'baris-total')}
            ${baris('Dipakai pribadi', '− ' + formatRupiah(l.prive))}
            ${baris('Sisa untung', formatRupiah(l.laba_bersih - l.prive), 'baris-total')}
            <p class="keterangan" style="margin-top:8px">${escapeHtml(d.margin.keterangan)}
              Pemeriksaan: kalau isi toko kira-kira tetap, total kulakan (${formatRupiah(d.uang_jadi_barang)}) seharusnya mirip modal barang terjual (${formatRupiah(l.hpp)}).</p>`));
    } else {
        kanan.push(kartu('Untung', KIRA, `<p>${escapeHtml(d.margin.keterangan)}</p><a class="tombol btn-biasa" href="barang.html">Buka Barang & Harga</a>`));
    }

    const nb = d.nilai_barang;
    kanan.push(kartu('Nilai barang di toko', KIRA, nb.nilai_barang === null
        ? '<p>Belum bisa dihitung. Lakukan <a href="stok-opname.html">stok opname</a> sekali sebagai titik awal.</p>'
        : `${baris(`Stok opname ${escapeHtml(formatTanggal(nb.tanggal_opname, false))}`, formatRupiah(nb.nilai_opname))}
           ${baris('Ditambah kulakan sejak itu', '+ ' + formatRupiah(nb.kulakan_sejak_opname))}
           ${baris('Dikurangi modal barang terjual', '− ' + formatRupiah(nb.hpp_sejak_opname))}
           ${baris('Perkiraan nilai barang', formatRupiah(nb.nilai_barang), 'baris-total')}`));

    kanan.push(kartu(`Uang pada ${escapeHtml(formatTanggal(d.sampai, false))}`, PASTI, `
        ${baris('Di laci toko', formatRupiah(d.saldo.laci))}
        ${baris('Dipegang Ibu', formatRupiah(d.saldo.uang_di_ibu))}
        ${baris('QRIS di rekening (total)', formatRupiah(d.saldo.qris))}`));

    kanan.push(kartu('Sisa utang sekarang', PASTI, `
        ${d.utang.per_supplier.length
            ? d.utang.per_supplier.map((s) => baris(
                `${escapeHtml(s.nama)}${s.jatuh_tempo_terdekat ? ` <span class="keterangan">(jatuh tempo ${escapeHtml(formatTanggal(s.jatuh_tempo_terdekat, false))})</span>` : ''}`,
                formatRupiah(s.sisa))).join('')
            : '<p class="keterangan">Tidak ada utang.</p>'}
        ${baris('Total utang', formatRupiah(d.utang.total), 'baris-total')}`));

    html += `<div class="grid grid-2 mb"><div>${kiri.join('')}</div><div>${kanan.join('')}</div></div>`;

    html += kartu('Penjualan per hari', '', d.per_hari.length === 0
        ? '<p class="keterangan">Belum ada hari yang ditutup pada periode ini.</p>'
        : `<div class="tabel-wrap"><table>
            <thead><tr><th>Tanggal</th><th class="angka">Tunai</th><th class="angka">QRIS</th><th class="angka">Total</th></tr></thead>
            <tbody>${d.per_hari.map((p) => `
              <tr>
                <td><a href="tutup-hari.html?tanggal=${escapeHtml(p.tanggal)}">${escapeHtml(formatTanggal(p.tanggal))}</a>${p.peringatan ? ' <span class="label-perkiraan">minus, cek lagi</span>' : ''}</td>
                <td class="angka">${formatRupiah(p.penjualan_tunai)}</td>
                <td class="angka">${formatRupiah(p.qris)}</td>
                <td class="angka"><b>${formatRupiah(p.penjualan_total)}</b></td>
              </tr>`).join('')}</tbody></table></div>`);

    if (d.data_lama.jumlah_hari) {
        html += kartu('Data lama (buku Ibu)', '', `<p>${d.data_lama.jumlah_hari} hari, total setoran ${formatRupiah(d.data_lama.total_setoran)}.</p>
          <p class="keterangan">Hanya berisi setoran tanpa rincian uang keluar, jadi tidak dihitung sebagai penjualan.</p>`);
    }

    isiLaporan.innerHTML = html;
}

function aturPeriode(periode: string) {
    const hari = hariIni();
    const d = new Date(`${hari}T00:00:00Z`);
    const hariKe = (d.getUTCDay() + 6) % 7; // Senin = 0
    const awalMinggu = tambahHari(hari, -hariKe);
    const awalBulan = hari.slice(0, 8) + '01';

    if (periode === 'minggu-ini') {
        inputDari.value = awalMinggu;
        inputSampai.value = hari;
    } else if (periode === 'minggu-lalu') {
        inputDari.value = tambahHari(awalMinggu, -7);
        inputSampai.value = tambahHari(awalMinggu, -1);
    } else if (periode === 'bulan-ini') {
        inputDari.value = awalBulan;
        inputSampai.value = hari;
    } else if (periode === 'bulan-lalu') {
        const akhirBulanLalu = tambahHari(awalBulan, -1);
        inputDari.value = akhirBulanLalu.slice(0, 8) + '01';
        inputSampai.value = akhirBulanLalu;
    }
    pilihanPeriode.querySelectorAll('button').forEach((b) => b.classList.toggle('aktif', b.dataset.periode === periode));
    loadData();
}

// ==========================================
// 4. EVENT LISTENERS UTAMA
// ==========================================
pilihanPeriode.querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => aturPeriode(b.dataset.periode!));
});

formRentang.addEventListener('submit', (e) => {
    e.preventDefault();
    pilihanPeriode.querySelectorAll('button').forEach((b) => b.classList.remove('aktif'));
    loadData();
});

btnCetak.addEventListener('click', () => window.print());

// ==========================================
// 5. INISIALISASI (Dijalankan Saat Halaman Dimuat)
// ==========================================
document.addEventListener('DOMContentLoaded', () => aturPeriode('minggu-ini'));

export { };
