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
