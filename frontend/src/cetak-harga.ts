// ==========================================
// 1. KONFIGURASI & DEKLARASI ELEMEN DOM
// ==========================================
import { panggilApi, pesanError, escapeHtml, formatRupiah } from './umum';

interface Barang { id: number; nama: string; kategori: string; satuan: string; harga_jual: number; }

const isiHarga = document.getElementById('isiHarga') as HTMLDivElement;
const pakaiSatuan = document.getElementById('pakaiSatuan') as HTMLInputElement;
const btnCetak = document.getElementById('btnCetak') as HTMLButtonElement;

let semuaBarang: Barang[] = [];

// ==========================================
// 2. FUNGSI API (Fetch ke Backend)
// ==========================================
async function loadData() {
    try {
        const result = await panggilApi<Barang[]>('/barang');
        semuaBarang = result.data.filter((b) => b.harga_jual > 0);
        renderData();
    } catch (error) {
        isiHarga.innerHTML = `<div class="pesan pesan-bahaya">${escapeHtml(pesanError(error))}</div>`;
    }
}

// ==========================================
// 3. FUNGSI UI & TAMPILAN
// ==========================================
function renderData() {
    if (semuaBarang.length === 0) {
        isiHarga.innerHTML = '<p>Belum ada barang. Isi dulu di menu <a href="barang.html">Barang &amp; Harga</a>.</p>';
        return;
    }
    const perKategori = new Map<string, Barang[]>();
    for (const b of semuaBarang) {
        const isi = perKategori.get(b.kategori) ?? [];
        isi.push(b);
        perKategori.set(b.kategori, isi);
    }
    isiHarga.innerHTML = [...perKategori.entries()].map(([kategori, daftar]) => `
      <div class="kelompok">
        <h2>${escapeHtml(kategori)}</h2>
        ${daftar.map((b) => `
          <div class="harga-baris">
            <span>${escapeHtml(b.nama)}</span>
            <span class="harga">${formatRupiah(b.harga_jual)}${pakaiSatuan.checked ? ` / ${escapeHtml(b.satuan)}` : ''}</span>
          </div>`).join('')}
      </div>`).join('');
}

// ==========================================
// 4. EVENT LISTENERS UTAMA
// ==========================================
pakaiSatuan.addEventListener('change', renderData);
btnCetak.addEventListener('click', () => window.print());

// ==========================================
// 5. INISIALISASI (Dijalankan Saat Halaman Dimuat)
// ==========================================
document.addEventListener('DOMContentLoaded', loadData);

export { };
