# AGENTS.md — Aturan Bersama untuk Semua AI di Proyek Ini

Proyek ini dikerjakan oleh **dua AI secara bergantian**:
- **Claude** (Claude Code, di VS Code)
- **Antigravity** (agent di Antigravity IDE)

File ini adalah **satu-satunya sumber aturan**. Claude membacanya lewat `CLAUDE.md`,
Antigravity lewat `.agent/rules/kolaborasi.md`. Kalau aturan berubah, ubah DI SINI saja.

---

## WAJIB: Protokol Kolaborasi

### Saat MULAI sesi
1. Baca `CATATAN_KERJA.md`, terutama entri paling atas (paling baru).
2. Jalankan `git status` dan `git log --oneline -10` untuk melihat perubahan terakhir.
3. Kalau ada perubahan yang belum di-commit dari AI lain, **jangan ditimpa**. Tanyakan ke pengguna dulu.
4. Di balasan pertama, sebutkan singkat: "Kerjaan terakhir dari [Claude/Antigravity]: ...".

### Saat SELESAI sesi (atau selesai satu tugas)
1. Tambahkan entri baru di **paling atas** bagian "Riwayat" di `CATATAN_KERJA.md` dengan format yang ada di sana.
2. Commit perubahan dengan pesan yang diawali nama AI:
   - `[Claude] perbaiki rumus saldo laci`
   - `[Antigravity] tambah halaman kasbon`
3. Jangan commit `backend/.env` atau file rahasia lain.

### Aturan main
- Jangan bekerja bersamaan dengan AI lain di file yang sama. Bergantian.
- Jangan menghapus atau menulis ulang besar-besaran kode buatan AI lain tanpa izin pengguna.
- Kalau menemukan bug di kode AI lain, perbaiki lalu catat di `CATATAN_KERJA.md` bagian "Untuk AI berikutnya".
- Bahasa komunikasi dengan pengguna: **Bahasa Indonesia** yang sederhana.

---

## Fokus Saat Ini
1. **Sekarang:** selesaikan pencatatan Ibu dengan metode perhitungan (Tahap 1, tanpa AI).
   Rencana kerjanya di `RENCANA_BUAT_ULANG.md` bagian 5.
2. **Nanti:** metode komputasi / AI untuk sisi Ayah (cerita Ayah → catatan, Tahap 2). Jangan dikerjakan sekarang,
   cukup siapkan tempat datanya (`sumber`, `status`, `log_cerita_ai`).
3. `01_MASALAH_TOKO.md`, `02_SOLUSI_TOKO.md`, `03_PEGANGAN_METODE_LABA_KOTOR.txt` **jangan diubah** tanpa izin pengguna.

## Tentang Proyek

Aplikasi pencatatan keuangan **toko plastik di pasar tradisional** (Tahap 1, tanpa AI).
Konsep inti: **Kantong & Mutasi** dan **Metode Laba Kotor**.

Dokumen acuan (baca jika menyentuh logika bisnis):
- `01_MASALAH_TOKO.md` — kondisi toko
- `02_SOLUSI_TOKO.md` — rancangan solusi (**acuan utama**)
- `03_PEGANGAN_METODE_LABA_KOTOR.txt` — cara hitung perkiraan laba
- `README.md` — cara install & menjalankan (**ini yang sesuai kondisi kode sekarang**)
- `MANUAL_BOOK_APLIKASI_TOKO.txt` — panduan untuk pengguna toko
- `RENCANA_BUAT_ULANG.md` — rencana versi sederhana (sedang dibahas)

Diskusi awal soal masalah & solusi berlangsung dengan Claude di folder `C:\Users\Aeng\Downloads\projeck uRG`
(20-21 Desember 2026). Ringkasan kebutuhan dari diskusi itu ada di `RENCANA_BUAT_ULANG.md` bagian 3.

> Catatan: `05_PROMPT_ANTIGRAVITY.md` adalah prompt awal (menyebut EJS/ORM). Kode yang sebenarnya
> dibangun memakai Vite + API Express + SQL murni. Ikuti kondisi kode & `README.md`, bukan prompt lama itu.

### Teknologi
- **Backend** `backend/`: Node.js + Express 5 + TypeScript + MySQL (`mysql2/promise`, SQL murni, tanpa ORM) + Zod + express-session. Port `3001`.
- **Frontend** `frontend/`: Vite Multi-Page App (satu file HTML per halaman + Vanilla TypeScript di `frontend/src/pages/`) + Tailwind (CDN) + Chart.js. Port `2000`.
- **Database**: MySQL, zona waktu `Asia/Jakarta`. **Semua uang = INT Rupiah, jangan pernah float.**
- **Test**: Vitest di `backend/tests/`.

### Struktur backend (pola MVC)
- `routes/` → `controllers/` (tipis) → `models/` (query SQL)
- Rumus bisnis (penjualan, saldo, laba, stok opname) ada di `backend/src/models/services/`, **bukan** di controller.

### Perintah
```powershell
npm run dev        # jalankan frontend + backend
npm test           # unit test backend
npm run build      # cek TypeScript + build
npm run db:migrate # buat tabel
npm run db:seed    # isi data contoh
```
Setelah mengubah logika di `models/services/`, **jalankan `npm test`**.

### Pengguna aplikasi
- **Ibu**: pengguna utama, bukan orang teknis, sering pakai HP → tampilan harus sederhana, huruf besar, mobile-first.
- **Anak**: admin, isi data mingguan.

### Folder yang JANGAN diubah
- `viteTS/` — proyek latihan/contoh lama (bukan bagian aplikasi toko). Abaikan.
- `node_modules/`, `dist/`
