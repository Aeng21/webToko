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
