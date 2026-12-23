# Catatan Kerja Bersama (Claude + Antigravity)

File ini adalah "buku catatan serah terima" antar AI.
Setiap AI **wajib membaca** bagian paling atas Riwayat sebelum mulai, dan **wajib menambah entri** setelah selesai.
Entri terbaru selalu ditaruh **paling atas**.

## Format entri

```
### YYYY-MM-DD — [Claude / Antigravity] — judul singkat
**Dikerjakan:**
- ...
**File diubah:**
- ...
**Belum selesai / Untuk AI berikutnya:**
- ...
```

---

## Riwayat

### 2026-12-23 — [Antigravity] — Ganti icon website (favicon) dan logo dengan logo BJ
**Dikerjakan:**
- Menyiapkan `frontend/public/logo.png` (latar transparan, rapi tanpa titik sisa di tepi bawah) dan `frontend/public/favicon.png` (persegi 256×256 berlatar putih bulat agar jelas di tab terang maupun gelap) dari gambar logo BJ yang dikirim pengguna.
- Memasang `<link rel="icon">` dan `<link rel="apple-touch-icon">` ke `/favicon.png` di semua 8 file HTML halaman.
- Mengganti ikon toko bawaan pada logo sidebar (`.brand-logo`) dan logo header HP (`.topbar-logo`) di `frontend/src/layout.ts` agar menampilkan `/logo.png`, serta menyesuaikan gaya wadah logo di `frontend/src/umum.css` (latar putih rapi).
- `npm run build` lulus tanpa error, `logo.png` dan `favicon.png` ikut masuk ke `frontend/dist/`.

**File diubah:**
- `frontend/public/logo.png` (baru), `frontend/public/favicon.png` (baru), `frontend/src/layout.ts`, `frontend/src/umum.css`, 8 file `frontend/*.html`, `CATATAN_KERJA.md`

**Belum selesai / Untuk AI berikutnya:**
- Halaman baru wajib menyertakan `<link rel="icon" type="image/png" href="/favicon.png" />` dan `<link rel="apple-touch-icon" href="/favicon.png" />` di `<head>`.

### 2026-12-23 — [Claude] — Hilangkan kedipan "web tanpa CSS" saat refresh
**Dikerjakan:**
- Penyebab 1: `umum.css` di-import dari `umum.ts`, jadi di mode dev CSS baru masuk setelah JS jalan. Sekarang dipasang
  lewat `<link rel="stylesheet" href="/src/umum.css">` di `<head>` tiap halaman (setelah `<style>` halaman, urutan sama
  seperti sebelumnya). Import di `umum.ts` dihapus.
- Penyebab 2: sidebar/header/menu bawah dipasang JS. Sekarang `body:not(.layout-siap)` disembunyikan, dan
  `pasangLayout()` menambah class `layout-siap` setelah kerangka terpasang.
- **Halaman baru wajib** punya `<link rel="stylesheet" href="/src/umum.css">` di `<head>`.

**File diubah:**
- 8 file HTML halaman, `frontend/src/umum.ts`, `frontend/src/umum.css`, `frontend/src/layout.ts`, `CATATAN_KERJA.md`

### 2026-12-23 — [Claude] — Menu bawah 5 tombol, bilah Simpan, ukuran HP
**Dikerjakan:**
- Menu bawah HP jadi 5 tombol: Tutup Hari, Laporan, **Beranda (tengah, lingkaran hijau menonjol)**, Barang, Lainnya.
  "Lainnya" sekarang berisi Supplier & Utang, Stok Opname, Data Lama, Cetak Harga. Tinggi menu 64px (`--tinggi-navb`).
- Tutup Hari: bilah "Penjualan hari ini / Simpan" menutupi menu bawah. Sekarang duduk tepat di atas menu bawah.
- Di HP (≤640px) ukuran dikecilkan: huruf dasar 16px, kartu padding 16px, angka ringkas 1.3rem, kotak sapaan Beranda
  lebih pendek, 4 kartu angka Beranda jadi 2 kolom (ikon di atas). Aturan ini ada di blok paling akhir `umum.css`.
  Laptop tidak berubah. Aturan ukuran di `AGENTS.md` ikut diperbarui (permintaan pengguna).

**File diubah:**
- `frontend/src/layout.ts`, `frontend/src/umum.css`, `frontend/index.html`, `frontend/tutup-hari.html`,
  `AGENTS.md`, `MANUAL_BOOK_APLIKASI_TOKO.txt`, `CATATAN_KERJA.md`

**Belum selesai / Untuk AI berikutnya:**
- Belum dicoba di HP asli.

### 2026-12-23 — [Claude] — Navigasi bawah untuk HP
**Dikerjakan:**
- Di layar < 1024px sidebar tidak dipakai lagi. Diganti navigasi bawah tetap: Beranda, Tutup Hari, Laporan, Lainnya.
  "Lainnya" membuka lembar dari bawah berisi Barang & Harga, Supplier & Utang, Stok Opname, Data Lama, Cetak Harga.
  Kalau sedang di salah satu halaman itu, tombol "Lainnya" ikut aktif.
- Di HP: tombol ☰ dan tombol Tutup Hari di header disembunyikan (sudah ada di menu bawah), diganti logo toko kecil.
- Laptop tidak berubah (sidebar + tombol ☰ untuk menciutkan). Kode menu geser HP lama (`sidebar-buka`, overlay) dihapus.
- Daftar menu bawah diatur lewat `NAV_BAWAH` di `layout.ts`. Manual book bagian menu ikut diperbarui.
- Dicek lewat screenshot 375px & 360px (iframe) dan 1440px.

**File diubah:**
- `frontend/src/layout.ts`, `frontend/src/umum.css`, `MANUAL_BOOK_APLIKASI_TOKO.txt`, `CATATAN_KERJA.md`

**Belum selesai / Untuk AI berikutnya:**
- Belum dicoba di HP asli.

### 2026-12-23 — [Claude] — Garis pemisah di sidebar yang diciutkan
**Dikerjakan:**
- Ruang judul grup di sidebar yang diciutkan terlihat kosong. Sekarang diisi garis pemisah tipis (28px, putih 25%)
  lewat `.nav-grup::after`, teksnya dibuat transparan. Posisi ikon tetap sama dengan saat sidebar dibuka.
- Di HP (<1024px) garis disembunyikan dan judul grup tampil seperti biasa.

**File diubah:**
- `frontend/src/umum.css`, `CATATAN_KERJA.md`

### 2026-12-23 — [Claude] — Huruf 18px, sidebar tidak bergeser, cek HP & manual book
**Dikerjakan:**
- Huruf dasar 16px -> **18px**, paling kecil **16px** (`0.889rem`). Judul di header HP 1.1rem.
- Sidebar diciutkan: judul grup tidak lagi `display:none` tapi `visibility:hidden`, jadi ikon tetap di posisi yang sama
  dengan menu saat sidebar dibuka. Di HP (<1024px) judul grup dipaksa tampil.
- Tombol "Tutup Hari" di header HP sekarang bertulisan (ikonnya yang disembunyikan).
- Teks yang bergantung letak ("form di kiri", "di bawah") diganti nama form.
- Semua 8 halaman dicek di lebar 375px dan 360px lewat iframe (cara ini menghindari batas lebar jendela Edge headless).
- Manual book dicocokkan dengan layar: Laragon (bukan XAMPP), sidebar ikon, label "Utang sebelum pakai aplikasi",
  letak "Cetak laporan", letak "Daftar barang".

**File diubah:**
- `frontend/src/umum.css`, semua `frontend/*.html` yang punya ukuran huruf kecil, `frontend/src/barang.ts`,
  `frontend/src/supplier.ts`, `frontend/src/stok-opname.ts`, `MANUAL_BOOK_APLIKASI_TOKO.txt`, `AGENTS.md`

**Untuk AI berikutnya:**
- Aturan: huruf dasar 18px, tidak ada tulisan di bawah 16px (0.889rem).
- Cek tampilan HP: bungkus halaman dalam `<iframe style="width:375px">` lalu screenshot, jangan `--window-size` < 500.
- Grafik 7 hari di Beranda belum dicek dengan data sungguhan (database kosong); angka memakai format pendek "1,5 jt".

### 2026-12-23 — [Claude] — Tulisan diperbesar, warna pudar digelapkan
**Dikerjakan:**
- Pengguna mengeluh tulisan kecil dan pudar lagi setelah rombakan tampilan. Hiasan (breadcrumb, footer, grafik, dll) tetap, sesuai permintaan.
- Huruf dasar 15px -> 16px. Semua ukuran di bawah 14px (0.75-0.87rem, 26 tempat) dinaikkan ke 0.875rem (14px).
- Warna digelapkan: `--tinta-2` #3b4842, `--tinta-3` #4e5c54, placeholder #6b7a72, teks sidebar pudar #b4d0c0 / #c4dccd.
- Dicek lewat screenshot Edge headless (1440px dan 520px). `npm run build` lulus.

**File diubah:**
- `frontend/src/umum.css`, `frontend/index.html`, `frontend/tutup-hari.html`, `frontend/data-lama.html`, `AGENTS.md`

**Untuk AI berikutnya:**
- Aturan: tidak ada tulisan di bawah 14px (0.875rem), jangan pakai abu-abu lebih muda dari `--tinta-3`.
- Screenshot Edge headless di bawah ~500px terlihat terpotong di kanan; itu batas lebar jendela headless, di 520px normal. Belum dicek di HP sungguhan.

### 2026-12-23 — [Claude] — Rombak tampilan: web modern, sidebar, tema hijau tua, "Berkah Jaya"
**Dikerjakan:**
- Permintaan pengguna: tampilan seperti web modern (sidebar buka/tutup, header, footer), ukuran normal (tidak kebesaran),
  tema hijau tua, nama toko **Berkah Jaya**, isi halaman selebar layar. Aturan huruf besar (RENCANA bagian 4) dinyatakan diganti.
- `frontend/src/layout.ts` (baru): sidebar + header + footer dipasang otomatis dari `umum.ts`. Sidebar diciutkan jadi ikon
  di laptop (disimpan di localStorage), jadi menu geser di layar < 1024px. Ikon SVG sendiri.
- `umum.css` ditulis ulang (huruf 15px, grid `grid-4`, `grid-2`, `grid-utama`, `grid-form`, kartu `statistik`).
- Beranda jadi dashboard (kartu angka, grafik penjualan 7 hari dari `/api/laporan`, panel "Perlu perhatian").
  Tutup Hari 2 kolom (ringkasan menempel di kanan, bilah bawah di HP). Laporan: kartu angka + 2 kolom.
  Barang, Supplier, Stok Opname, Data Lama, Cetak Harga: form kiri + tabel kanan.
- Manual book, README, AGENTS.md, RENCANA bagian 4 disesuaikan. Backend tidak diubah.

**File diubah:**
- semua `frontend/*.html`, `frontend/src/layout.ts` (baru), `umum.css`, `umum.ts`, `beranda.ts`, `tutup-hari.ts`,
  `laporan.ts`, `barang.ts`, `supplier.ts`, `MANUAL_BOOK_APLIKASI_TOKO.txt`, `README.md`, `AGENTS.md`, `RENCANA_BUAT_ULANG.md`

**Untuk AI berikutnya:**
- Halaman baru: `<body data-halaman="id" data-judul="..." data-keterangan="...">` + `<div class="konten">`, lalu tambahkan
  menunya di array `MENU` di `layout.ts`.
  Jangan gabungkan `&amp;` di atribut `<body>` dengan blok `<style>` di halaman yang sama: `vite build` gagal
  ("No matching HTML proxy module"). Di barang.html gaya dipindah ke atribut style. Catatan soal urutan CSS (umum.css dimuat setelah `<style>` halaman) masih berlaku.
- Dicek lewat screenshot Edge headless (1440px dan 520px) memakai data yang ada; tidak ada data uji yang ditambahkan.

### 2026-12-23 — [Claude] — Tampilan lebih modern (tema warna barang plastik)
**Dikerjakan:**
- `frontend/src/umum.css` ditulis ulang: variabel warna (biru ember, hijau, merah, kuning), bilah judul atas (`.appbar`)
  dengan tombol "‹ Beranda", kartu bersudut besar, kotak uang dengan "Rp" di depan, modal muncul dari bawah di HP.
  Aturan untuk orang tua tetap: huruf >=18px, kontras tiap pasangan warna >=7:1, tombol >=56px, tanpa CDN.
- Beranda: bidang biru + tombol kuning "Tutup hari ini", menu ubin warna-warni, "Uang sekarang" berbentuk kotak 2x2.
- Tutup Hari: langkah 1-4 disambung garis, hasil berwarna hijau, bilah bawah menempel (penjualan + tombol Simpan).
- Barang: tabel diganti daftar kartu (tabel terpotong di HP). `pasangInputUang` di `umum.ts` sekarang membungkus input.
- Dicek lewat screenshot Edge headless (lebar 520px).

**File diubah:**
- `frontend/src/umum.css`, `frontend/src/umum.ts`, semua `frontend/*.html`, `frontend/src/beranda.ts`,
  `frontend/src/tutup-hari.ts`, `frontend/src/barang.ts`, `CATATAN_KERJA.md`

**Untuk AI berikutnya:**
- PENTING: CSS dari `umum.css` dimuat Vite SETELAH `<style>` halaman. Gaya halaman yang menimpa kelas di `umum.css`
  harus lebih spesifik (contoh `.kartu.kotak-hasil`, `.sambutan .btn-tutup-hari`), kalau tidak akan kalah.
- MySQL yang dipakai adalah MySQL 8.4 dari Laragon (port 3306), bukan MariaDB XAMPP (port 3307).

### 2026-12-23 — [Claude] — Buat ulang versi sederhana (langkah 0-6) + manual book
**Dikerjakan:**
- Langkah 0: versi lama ditandai git tag `v1-antigravity`, kode lama di `backend/` & `frontend/` dihapus.
- Langkah 1: database baru `toko_plastik_v2` (`backend/sql/schema.sql`), backend MVC gaya `viteTS/`, rumus di
  `models/services/` + 21 unit test (contoh 1,5 juta, 24%, 372 ribu lulus). API dicoba manual dengan curl, angka cocok.
- Langkah 2-5: 8 halaman (Beranda, Tutup Hari, Laporan, Barang, Supplier & Utang, Stok Opname, Data Lama, Cetak Harga),
  huruf besar sesuai aturan bagian 4, tanpa CDN. `npm run build` lulus. Tampilan dicek lewat screenshot Edge headless.
- Langkah 6: `README.md`, `MANUAL_BOOK_APLIKASI_TOKO.txt` (ditulis ulang, ringkas), `AGENTS.md`, `database.sql`,
  catatan "tidak dipakai" di `05_PROMPT_ANTIGRAVITY.md`, status di `RENCANA_BUAT_ULANG.md` (bagian 5.7).
- `backend/.env` (lokal, tidak di-commit): `DB_NAME` diganti ke `toko_plastik_v2`, `SESSION_SECRET` dihapus.
  Database lama `toko_plastik` tidak disentuh. Database v2 dikosongkan lagi setelah uji coba.

**File diubah:**
- `backend/` (semua), `frontend/` (semua), `README.md`, `MANUAL_BOOK_APLIKASI_TOKO.txt`, `AGENTS.md`,
  `database.sql`, `05_PROMPT_ANTIGRAVITY.md`, `RENCANA_BUAT_ULANG.md`, `CATATAN_KERJA.md`

**Belum selesai / Untuk AI berikutnya:**
- Belum dicoba langsung oleh Ibu di HP. Perbaikan berikutnya sebaiknya berdasarkan masukan dari percobaan itu.
- Form uang keluar (modal di Tutup Hari) belum dicek dengan klik sungguhan di browser; logikanya sudah dicek lewat API.
- Tahap 2 (AI cerita Ayah): tabel `log_cerita_ai` dan kolom `sumber`/`status`/`log_cerita_id` di `kejadian` sudah siap.

### 2026-12-23 — [Claude] — Plan final buat ulang
**Dikerjakan:**
- Mencatat keputusan pengguna: gaya viteTS, kasbon tidak masuk sistem, tanpa login, Claude yang mengerjakan.
- Menulis rencana kerja final di `RENCANA_BUAT_ULANG.md` bagian 5 (8 halaman, database, rumus, struktur kode, urutan langkah).

**File diubah:**
- `RENCANA_BUAT_ULANG.md`, `CATATAN_KERJA.md`

**Belum selesai / Untuk AI berikutnya:**
- Menunggu persetujuan pengguna untuk mulai langkah 0.

### 2026-12-23 — [Claude] — Revisi rencana: dicocokkan dengan diskusi awal
**Dikerjakan:**
- Membaca riwayat chat diskusi awal di folder `projeck uRG` (20-21 Desember 2026).
- Merevisi bagian 3 `RENCANA_BUAT_ULANG.md`: Stok Opname, Data Lama, dan Cetak Harga dikembalikan. Ditambah daftar "yang tidak boleh disederhanakan" dan konflik pilihan MVC (EJS vs gaya viteTS).

**File diubah:**
- `RENCANA_BUAT_ULANG.md`, `CATATAN_KERJA.md`

**Belum selesai / Untuk AI berikutnya:**
- Pengguna belum memutuskan: (1) Kasbon dipakai atau tidak, (2) MVC EJS atau gaya viteTS, (3) login, (4) siapa yang mengerjakan.

### 2026-12-23 — [Claude] — Analisis versi sekarang + rencana buat ulang
**Dikerjakan:**
- Menganalisis web buatan Antigravity (fitur, ukuran kode, ukuran huruf, warna) dan template `viteTS/`.
- Menulis hasilnya di `RENCANA_BUAT_ULANG.md`: penilaian tiap fitur, gaya kode template, usulan 5 halaman, aturan tampilan untuk orang tua.

**File diubah:**
- `RENCANA_BUAT_ULANG.md` (baru), `CATATAN_KERJA.md`

**Belum selesai / Untuk AI berikutnya:**
- Pengguna belum memutuskan daftar fitur final (bagian 3 di `RENCANA_BUAT_ULANG.md`). **Jangan mulai membuat ulang sebelum diputuskan.**
- Pengguna sempat memberi prompt ke Antigravity soal tulisan kecil. Prompt itu BELUM diterapkan dan tidak perlu diterapkan ke versi lama, karena akan dibuat ulang.

### 2026-12-23 — [Antigravity] — Konfirmasi aturan kolaborasi
**Dikerjakan:**
- Membaca `AGENTS.md` dan `CATATAN_KERJA.md`, serta memeriksa `git status` dan `git log`.
- Mengonfirmasi kesiapan mengikuti protokol kolaborasi bersama Claude.

**File diubah:**
- `CATATAN_KERJA.md`

**Belum selesai / Untuk AI berikutnya:**
- Tidak ada; siap menerima tugas berikutnya dari pengguna.

### 2026-12-23 — [Claude] — Menyiapkan sistem kolaborasi
**Dikerjakan:**
- Membuat `AGENTS.md` (aturan bersama), `CLAUDE.md` (untuk Claude), `.agent/rules/kolaborasi.md` (untuk Antigravity), dan file catatan ini.
- Menjalankan `git init` dan commit pertama berisi seluruh kode Tahap 1 buatan Antigravity.
- Menandai folder `viteTS/` sebagai proyek latihan yang tidak perlu diubah.

**File diubah:**
- `AGENTS.md`, `CLAUDE.md`, `.agent/rules/kolaborasi.md`, `CATATAN_KERJA.md`, `.gitignore`

**Belum selesai / Untuk AI berikutnya:**
- Antigravity: konfirmasi bahwa kamu sudah membaca file ini dengan menambah entri baru di atas entri ini.

### 2026-12-21 s/d 2026-12-22 — [Antigravity] — Membangun aplikasi Tahap 1
*(Dicatat ulang oleh Claude dari isi proyek, karena saat itu belum ada catatan kerja.)*
**Dikerjakan:**
- Backend Express + TypeScript + MySQL lengkap (auth, kejadian, tutup hari, supplier, kasbon, barang, laporan, stok opname, data lama, impor QRIS, pengaturan).
- Frontend Vite multi-page (13 halaman HTML).
- Unit test service (penjualan, saldo, laba, stok opname, CSV/Rupiah).
- `README.md` dan `MANUAL_BOOK_APLIKASI_TOKO.txt`.
