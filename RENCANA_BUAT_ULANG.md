# Rencana Membuat Ulang Aplikasi Toko (Versi Sederhana)

> Status: **USULAN**. Daftar fitur di bagian 3 masih menunggu keputusan pengguna.
> Ditulis oleh Claude, 2026-12-23. Dibaca oleh Claude dan Antigravity sebelum mengerjakan versi baru.

---

## 1. Hasil Analisis Versi Sekarang (buatan Antigravity)

### Ukuran
- **13 halaman**, 12 tabel database, 42 endpoint API, sekitar **10.700 baris kode**.
- Sebagai pembanding, template `viteTS/` (gaya yang biasa dipakai pengguna) hanya 1 halaman CRUD, sekitar 250 baris.

### Apakah fiturnya berlebihan?
Antigravity **tidak mengarang fitur**. Ia mengikuti daftar "fitur wajib" di `02_SOLUSI_TOKO.md` bagian 8
secara harfiah, lalu menambah cetak harga (padahal itu Tahap 3), mode gelap, tombol ukuran huruf,
sidebar yang bisa dilipat, ekspor Excel, grafik, dan stub AI.
Masalahnya: daftar di dokumen itu sendiri terlalu panjang untuk tahap awal.

Masalah inti toko (`01_MASALAH_TOKO.md` bagian 5) hanya:
1. tahu **penjualan, pengeluaran, modal** secara terpisah;
2. tahu **perkiraan untung**.

| Fitur | Dipakai siapa / seberapa sering | Penilaian |
|---|---|---|
| Tutup Hari | Ibu, **setiap malam** | **INTI** |
| Laporan | Ibu/Anak, mingguan | **INTI** |
| Daftar Barang (modal & jual) | Anak, sesekali | **Perlu**: dasar hitung perkiraan untung |
| Utang Supplier | Ibu, saat ada kulakan utang | **Perlu** jika kulakan utang sering terjadi |
| Catat Kejadian (halaman terpisah) | - | **Dobel**: form yang sama sudah ada di Tutup Hari. Membingungkan |
| Kasbon Pembeli | jarang | Opsional menurut dokumen sendiri → tunda |
| Stok Opname | sebulan sekali | Tunda, atau jadi 1 isian kecil di Laporan |
| Data Lama | sekali pakai | Tunda (bisa diimpor langsung ke database oleh Anak) |
| Impor QRIS CSV | QRIS jarang dipakai | Ganti dengan 1 isian "QRIS hari ini" di Tutup Hari |
| Cetak Daftar Harga | Tahap 3 | Tunda |
| Pengaturan, mode gelap, tombol A+, sidebar lipat | - | Hapus. Langsung buat besar dan jelas dari awal |
| Ekspor Excel, grafik, stub AI | - | Tunda |

Selain itu, **11 jenis kejadian** dan pilihan "Dari Kantong" (istilah teknis) diperlihatkan ke Ibu.
Seharusnya Ibu cukup menjawab pertanyaan sederhana, misalnya "Uang keluar untuk apa?" dan "Diambil dari laci atau uang di rumah?".

### Kenapa tulisan kecil dan kurang kelihatan?
- Desain dasarnya memakai ukuran kecil: `text-xs` 204 kali, `text-sm` 116 kali, `text-[11px]` 23 kali.
- Teks keterangan memakai warna abu-abu muda (`slate-400`/`slate-500`, sekitar 100 kali).
- Latar halaman hijau pucat (`#f0f6f2`) hampir sama dengan kartu putih, jadi batas antarbagian kabur.
- Perbaikannya hanya "ditambal" di `main.css` dengan banyak `!important` yang memaksa ukuran,
  bukan dirancang besar sejak awal. Hasilnya tidak konsisten.
- Tailwind dan font diambil dari internet (CDN). Kalau sinyal di pasar lemah, tampilan bisa berantakan.

---

## 2. Gaya Kode: Ikuti Template `viteTS/`

Pola yang dipakai pengguna (lihat `viteTS/frontend/player.html` dan `viteTS/frontend/src/player.ts`):

**Frontend**
- Satu file HTML per halaman, CSS ditulis di `<style>` dalam HTML itu (tanpa Tailwind, tanpa CDN).
- Satu file TS per halaman di `frontend/src/`, dibagi 5 bagian berkomentar:
  1. Konfigurasi & deklarasi elemen DOM
  2. Fungsi API (`fetch` ke backend)
  3. Fungsi UI & tampilan (render tabel, buka/tutup modal, `escapeHtml`)
  4. Event listeners utama
  5. Inisialisasi (`DOMContentLoaded`)
- Pola halaman: form tambah, tabel data, tombol Edit (membuka modal) dan Hapus (`confirm`).
- Respons API selalu `{ success, data, message }`.

**Backend**
- `server.ts` (helmet, cors, rate limit, 404 handler, error handler)
- `config/database.ts` (pool `mysql2/promise`)
- `routes/xxxRoutes.ts` → `controllers/xxxController.ts` (class + method static, validasi **Zod** `safeParse`, `parseId`)
  → `models/xxxModel.ts` (class + method static, SQL murni)
- Rumus (penjualan, untung) boleh di `models/services/` dan diberi unit test.

---

## 3. Usulan Fitur Versi Baru (revisi 2, menunggu keputusan)

> Revisi 2: dicocokkan dengan chat diskusi awal (folder `projeck uRG`, 20-21 Desember 2026).
> Revisi 1 sempat menunda Stok Opname, Data Lama, dan Cetak Harga. Itu **salah**, karena ketiganya diminta pengguna sendiri.

### Kebutuhan dari diskusi awal (kata-kata pengguna)
| Kebutuhan | Dijawab oleh |
|---|---|
| "masuk berapa, keluar berapa" | Tutup Hari + Laporan |
| "uang yang jadi barang berapa" | Laporan (total kulakan, pasti) |
| "barang di toko total berapa" | Laporan (perkiraan nilai barang) + **Stok Opname** untuk koreksi |
| "utang ke toko lain dan pembayaran utangnya" | Supplier & Utang |
| Uang yang sudah dihitung ibu terpakai lagi malamnya (rokok) | Tutup Hari: uang keluar bisa "dari laci" atau "dari uang di rumah" |
| Untung (7000 - 5000 = 2000) | Laporan: perkiraan untung, butuh harga modal & jual di Barang |
| Opsional: bantu ayah melayani pembeli | **Cetak Daftar Harga** (dari data Barang) |
| Catatan buku ibu berbulan-bulan | **Data Lama**, juga bahan data untuk skripsi (prediksi/deteksi hari janggal) |
| Ayah tidak pakai komputer | Ayah tidak punya halaman. Ibu yang mengisi |

### Halaman
| Halaman | Isi | Status |
|---|---|---|
| **Beranda** | Tombol besar ke semua menu + penjualan kemarin + pengingat utang jatuh tempo | Wajib |
| **Tutup Hari** | Satu halaman berurutan: (1) uang dibawa pagi, (2) uang keluar dengan tombol jenis (Kulakan, Makan/Rokok, Biaya Toko, Bayar Utang, Retur) + "dari laci / dari uang di rumah", (3) setoran malam + receh ditinggal + QRIS, (4) hasil penjualan huruf sangat besar. **Menggantikan halaman Catat Kejadian yang dobel** | Wajib |
| **Laporan** | Penjualan, uang keluar per jenis, uang jadi barang, utang, saldo, perkiraan untung & nilai barang (label "perkiraan") | Wajib |
| **Barang** | Tabel CRUD pola template: nama, kategori, modal, jual | Wajib |
| **Supplier & Utang** | Supplier, sisa utang, jatuh tempo, bayar | Wajib |
| **Stok Opname** | 1 form: tanggal + nilai hasil hitung, tampil selisih | Wajib (kecil) |
| **Data Lama** | Isi banyak tanggal + setoran sekaligus | Wajib (kecil) |
| **Cetak Harga** | Daftar harga huruf besar siap cetak | Opsional (murah, datanya dari Barang) |

Dihapus / ditunda: Kasbon (tidak pernah disebut pengguna, ditambahkan Claude sendiri waktu itu, **tanya dulu**),
impor QRIS CSV (QRIS jarang, cukup isian angka di Tutup Hari), Pengaturan, mode gelap, tombol A+, sidebar, ekspor Excel, grafik.

### Yang TIDAK boleh disederhanakan
- **Rumus penjualan** di `02_SOLUSI_TOKO.md` bagian 4 dan **metode laba kotor** di `03_...txt`. Tes wajib: contoh 1,5 juta.
- **Struktur data kejadian di database** (jenis, dari kantong, ke kantong, `sumber`, `status`) dan tabel `log_cerita_ai`.
  Tahap 2 skripsi (AI memecah cerita ayah menjadi kejadian) mengisi tabel ini. Yang disederhanakan hanya **tampilan**, bukan datanya.
  Istilah "kantong" boleh tetap dipakai di kode, tapi jangan diperlihatkan ke Ibu.

### Konflik yang harus diputuskan: pola MVC
- Di diskusi awal pengguna memilih **pilihan A: MVC klasik, View dibuat server (EJS)**, supaya mudah dijelaskan ke dosen.
- Antigravity tidak mengikuti itu (ia memakai Vite + API).
- Template `viteTS/` juga **Vite + API**, sama dengan pilihan B di diskusi awal.
- Pengguna harus memilih: tetap A (EJS), atau pindah ke gaya `viteTS/`. Kalau pindah, di skripsi ditulis
  "backend MVC (Model, Controller, Routes), View berupa halaman HTML + TypeScript yang terpisah".

---

## 4. Aturan Tampilan (WAJIB, untuk orang tua)

- Ukuran huruf dasar **20px**. Tidak ada tulisan di bawah **18px**.
- Angka uang penting (penjualan, untung): minimal **32px**, tebal.
- Warna teks utama **hitam pekat `#111`** di atas **putih `#fff`**. Teks keterangan paling muda `#333`. **Dilarang** memakai abu-abu muda.
- Kontras minimal 7:1 (standar WCAG AAA).
- Tombol tinggi minimal **56px**, lebar penuh di HP, selalu ada tulisan (jangan cuma ikon).
- Warna tombol tegas: hijau `#1b7f3b` (simpan), biru `#0b57d0` (utama), merah `#b3261e` (hapus). Tulisan putih.
- Kotak isian tinggi minimal 56px, garis tepi 2px gelap, label tebal di atas kotak (jangan placeholder saja).
- Satu kolom, tanpa sidebar. Menu ada di Beranda dan tombol "← Kembali ke Beranda" di setiap halaman.
- Font bawaan perangkat (`Arial, sans-serif`), tanpa font dari internet.
- Rupiah selalu memakai titik ribuan: `Rp 1.500.000`.
- Bahasa sehari-hari: "Uang keluar", "Setoran malam", **bukan** "Kantong", "Mutasi", "Prive".
