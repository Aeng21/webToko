# Rencana Membuat Ulang Aplikasi Toko (Versi Sederhana)

> Status: **SUDAH DIKERJAKAN (2026-12-23)**, langkah 0-6 selesai. Catatan hasil di bagian 5.7.
> Ditulis oleh Claude, 2026-12-23. Dibaca oleh Claude dan Antigravity sebelum mengerjakan versi baru.

## Keputusan Pengguna (2026-12-23)
| Hal | Keputusan |
|---|---|
| Pola | **Gaya template `viteTS/`**. Tetap MVC: Model + Controller + Routes di backend, View = halaman HTML + TS (Vite) |
| Kasbon | **Tidak masuk sistem**, cukup di buku (jarang dan kecil) |
| Login | **Tanpa login** |
| Pengerjaan | **Claude** |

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

## 4. Aturan Tampilan (DIGANTI)

> **Tidak berlaku lagi sejak 2026-12-23.** Pengguna meminta tampilan web modern: sidebar buka/tutup, header, footer,
> ukuran normal, tema hijau tua, nama toko Berkah Jaya. Lihat `AGENTS.md` bagian Teknologi. Aturan lama di bawah disimpan sebagai arsip.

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

---

## 5. Rencana Kerja Final (dikerjakan Claude)

### 5.1 Halaman (8 halaman)

| # | Halaman | Yang bisa dilakukan Ibu/Anak |
|---|---|---|
| 1 | **Beranda** | Tombol besar ke semua menu. Lihat penjualan kemarin, hari yang belum ditutup, utang yang hampir jatuh tempo. Saat pertama kali dibuka: isi "uang awal" (receh di laci, uang yang dipegang Ibu) |
| 2 | **Tutup Hari** | Pilih tanggal (default hari ini) → isi uang dibawa pagi → tambah uang keluar (Kulakan / Makan-Rokok-Pribadi / Biaya Toko / Bayar Utang / Retur, dari laci atau dari uang di rumah, foto nota opsional, rincian barang kulakan opsional) → isi setoran malam, receh ditinggal, QRIS → lihat **penjualan hari ini** besar-besar + rincian rumusnya → Simpan |
| 3 | **Laporan** | Pilih minggu / bulan / rentang tanggal. Lihat: penjualan (tunai + QRIS), uang keluar per jenis, uang jadi barang, sisa utang, uang di laci & di Ibu, **perkiraan** untung kotor & bersih, **perkiraan** nilai barang di rak |
| 4 | **Barang** | Tabel + tambah/edit/hapus: nama, kategori, satuan, harga modal, harga jual, % untung. Riwayat harga tersimpan otomatis |
| 5 | **Supplier & Utang** | Tabel supplier + sisa utang + jatuh tempo terdekat. Klik supplier: riwayat ambil utang & bayar |
| 6 | **Stok Opname** | Isi tanggal + nilai barang hasil hitung. Lihat selisih dengan perkiraan |
| 7 | **Data Lama** | Isi banyak tanggal + setoran sekaligus dari buku Ibu |
| 8 | **Cetak Harga** | Daftar harga huruf besar per kategori, siap cetak A4 |

Kasbon: tidak ada di sistem. Akibatnya, kalau pembeli melunasi kasbon tunai ke laci, uang itu ikut terhitung sebagai
penjualan hari pelunasan. Karena kasbon jarang dan kecil, ini bisa diterima.

### 5.2 Database (`toko_plastik_v2`, database baru, yang lama tidak disentuh)

| Tabel | Isi |
|---|---|
| `pengaturan_awal` | 1 baris: receh awal laci, uang awal di Ibu, tanggal mulai |
| `tutup_hari` | per tanggal: bawa pagi, setoran malam, receh ditinggal, QRIS, `data_lama` (ya/tidak) |
| `kejadian` | uang keluar: tanggal, jenis, dari kantong, ke kantong, jumlah, supplier, jatuh tempo, catatan, foto nota, `sumber` (FORM/SUARA/TEKS), `status` (DRAF/TERKONFIRMASI) |
| `kulakan_detail` | rincian barang per kulakan (opsional), untuk bobot margin |
| `supplier` | nama, telepon, catatan |
| `barang` + `riwayat_harga` | daftar barang dan perubahan harga |
| `stok_opname` | tanggal, nilai hasil hitung |
| `log_cerita_ai` | kosong, disiapkan untuk Tahap 2 (AI skripsi) |

### 5.3 Rumus (di `backend/src/models/services/`, wajib unit test)
- Penjualan tunai (02 bagian 4). Tes: contoh **Rp1.500.000**.
- Margin rata-rata tertimbang dan perkiraan laba (03). Tes: contoh **24%** dan laba kotor **Rp372.000**.
  Kalau belum ada rincian kulakan per barang, pakai rata-rata biasa dan diberi keterangan.
- Saldo laci, uang di Ibu, sisa utang per supplier.
- Perkiraan nilai barang = stok opname terakhir + kulakan sejak itu - HPP perkiraan sejak itu.

### 5.4 Struktur kode (persis pola `viteTS/`)
```
backend/src/
  server.ts               helmet, cors, rate limit, 404, error handler
  config/database.ts      pool mysql2
  routes/xxxRoutes.ts
  controllers/xxxController.ts   class static + Zod safeParse + parseId
  models/xxxModel.ts             class static + SQL murni
  models/services/        rumus
backend/tests/            vitest
frontend/
  index.html, tutup-hari.html, laporan.html, barang.html, supplier.html,
  stok-opname.html, data-lama.html, cetak-harga.html
  src/<halaman>.ts        5 bagian berkomentar seperti player.ts
  src/umum.ts             fungsi kecil yang dipakai semua halaman (format Rupiah, escapeHtml, API_URL)
  src/umum.css            gaya dasar huruf besar (aturan bagian 4), supaya tidak disalin 8 kali
```
Satu-satunya beda dari template: `umum.ts` dan `umum.css`, supaya aturan tampilan sama di semua halaman.
Gaya khusus tiap halaman tetap di `<style>` halaman itu.

### 5.5 Urutan pengerjaan (tiap langkah di-commit dan dicatat)
| Langkah | Isi | Bisa dicek pengguna |
|---|---|---|
| 0 | Tandai versi lama dengan git tag `v1-antigravity`, kosongkan `backend/` & `frontend/` | Versi lama bisa dikembalikan kapan saja |
| 1 | Database + backend dasar + rumus + unit test | `npm test` lulus (1,5 juta & 24%) |
| 2 | Beranda + **Tutup Hari** | **Berhenti di sini, pengguna mencoba dulu** (kalau bisa bersama Ibu) |
| 3 | Barang + Supplier & Utang | |
| 4 | Laporan | |
| 5 | Stok Opname + Data Lama + Cetak Harga | |
| 6 | Perbarui `README.md`, `MANUAL_BOOK_APLIKASI_TOKO.txt`, `AGENTS.md` | |

### 5.6 Catatan
- Tanpa login: siapa pun di Wi-Fi yang sama bisa membuka aplikasi. Aman untuk dipakai di rumah, jangan dibuka ke internet.
- `05_PROMPT_ANTIGRAVITY.md` dan `02_SOLUSI_TOKO.md` bagian 10 (EJS) menjadi tidak sesuai. Akan diberi catatan di langkah 6.

### 5.7 Hasil pengerjaan (2026-12-23)
- Langkah 0-6 dikerjakan sekaligus atas permintaan pengguna (titik berhenti di langkah 2 dilewati).
  **Belum dicoba bersama Ibu**; masukan dari percobaan itu adalah pekerjaan berikutnya.
- Tambahan kecil di luar rencana: kolom `utang_awal` di `supplier` (utang sebelum pakai aplikasi),
  kolom `perkiraan_saat_itu` di `stok_opname` (untuk selisih), tombol "+ Baru" supplier di form uang keluar.
- Uang keluar tidak bisa diedit, hanya dihapus lalu ditambah lagi (lebih sederhana untuk Ibu).
- Perkiraan nilai barang baru muncul setelah stok opname pertama (tanpa titik awal angkanya tidak bermakna).
- Bobot margin memakai rincian kulakan 3 bulan terakhir; kalau belum ada rincian, rata-rata biasa + keterangan.
