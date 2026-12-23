# Aplikasi Pencatatan Keuangan Toko Plastik (Tahap 1)

Aplikasi web pencatatan keuangan untuk toko plastik di pasar tradisional berbasis konsep **Kantong & Mutasi** serta **Metode Laba Kotor** (mengacu pada `01_MASALAH_TOKO.md`, `02_SOLUSI_TOKO.md`, dan `03_PEGANGAN_METODE_LABA_KOTOR.txt`).

## Teknologi
- **Backend (`backend/`)**: Node.js + Express 5 + TypeScript + MySQL (`mysql2/promise`, SQL murni) + Zod + `express-session` (`express-mysql-session`).
- **Frontend (`frontend/`)**: Vite Multi-Page App (HTML + Vanilla TypeScript per halaman, auto-reload) + Tailwind CSS (CDN) + Chart.js.
- **Database**: MySQL (zona waktu `Asia/Jakarta`, semua uang disimpan sebagai `INT` Rupiah tanpa float).
- **Pengujian**: Vitest (`backend/tests/`).

---

## 1. Prasyarat
- **Node.js** v20+ (teruji pada v24)
- **MySQL / MariaDB** (bisa dari **Laragon** atau **XAMPP**)

---

## 2. Cara Instalasi

1. Jalankan MySQL dari **Laragon** atau **XAMPP** (pastikan port `3306` aktif).
2. Salin konfigurasi lingkungan backend (jika belum ada):
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
   Sesuaikan isi `backend/.env` dengan MySQL lokal kamu:
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=toko_plastik
   PORT=3001
   FRONTEND_URL=http://localhost:2000
   SESSION_SECRET=ganti_dengan_rahasia_acak
   TZ=Asia/Jakarta
   ```
3. Pasang seluruh dependensi (root, backend, frontend):
   ```powershell
   npm install
   npm install --prefix backend
   npm install --prefix frontend
   ```
4. Buat database & jalankan migrasi tabel:
   ```powershell
   npm run db:migrate
   ```
   *(Alternatif: impor langsung file `database.sql` lewat phpMyAdmin / HeidiSQL.)*
5. Isi akun login dan data contoh **2 minggu** agar laporan langsung bisa dicoba:
   ```powershell
   npm run db:seed
   ```
   *(Jika ingin mengosongkan dan mengisi ulang data contoh: `npm run db:seed --prefix backend -- --force`)*

---

## 3. Akun Login Default
Hanya ada 2 akun sesuai kebutuhan toko (Ayah tidak memakai aplikasi):
- **Ibu**: username `ibu` | password `ibu123`
- **Anak (Admin)**: username `anak` | password `anak123`

---

## 4. Menjalankan Aplikasi

Jalankan frontend (Vite port `2000`, auto-reload) dan backend (Express port `3001`, `tsx watch`) bersamaan:
```powershell
npm run dev
```
Lalu buka browser di: **http://localhost:2000** (atau akses lewat HP dalam satu jaringan Wi-Fi yang sama menggunakan IP laptop).

### Perintah Penting Lainnya
- Jalankan semua **unit test** (rumus penjualan, saldo kantong, perkiraan laba, stok opname, CSV/Rupiah):
  ```powershell
  npm test
  ```
- Cek TypeScript & build produksi:
  ```powershell
  npm run build
  ```

---

## 5. Daftar Fitur Tahap 1
1. **Beranda**: ringkasan hari ini, tombol besar Tutup Hari, pengingat utang jatuh tempo ≤ 7 hari, daftar hari belum ditutup.
2. **Tutup Hari**: uang dibawa pagi, setoran malam, receh ditinggal (default kemarin), rincian rumus penjualan dalam bahasa sederhana, peringatan otomatis bila penjualan negatif, serta daftar & form cepat kejadian hari itu.
3. **Catat Kejadian**: pilihan "dari kantong" menyesuaikan otomatis per jenis, unggah foto nota, rincian barang opsional untuk kulakan, ubah/hapus.
4. **Supplier & Utang**: total & sisa utang per supplier, riwayat kulakan utang & bayar, jatuh tempo.
5. **Kasbon Pembeli**: daftar pembeli, tambah kasbon/pelunasan (bisa disembunyikan di menu Pengaturan).
6. **Daftar Barang**: modal, jual, % margin, otomatis catat riwayat perubahan harga, dan impor massal dari CSV.
7. **Laporan** (harian / mingguan / bulanan / rentang tanggal): pemisahan jelas **Angka PASTI** vs **Angka PERKIRAAN**, grafik penjualan harian, ekspor ke **CSV** & **Excel (.xlsx)**.
8. **Stok Opname**: hitung perkiraan nilai barang di rak dan selisihnya dengan hasil hitung fisik.
9. **Data Lama**: input cepat banyak tanggal sekaligus dari buku tulis ibu (ditandai "data lama", tidak masuk penjualan pasti).
10. **Impor QRIS CSV**: unggah CSV merchant dengan pemetaan kolom tanggal & jumlah yang fleksibel.
11. **Cetak Daftar Harga**: tampilan siap cetak A4 huruf besar per kategori (hanya nama barang & harga jual).
12. **Persiapan Tahap 2 (AI)**: kolom `sumber` (`FORM`/`SUARA`/`TEKS`), `status` (`DRAF`/`TERKONFIRMASI`), tabel `log_cerita_ai`, dan endpoint stub `POST /api/parse-cerita`.

---

## 6. Backup & Restore Database MySQL

Disarankan melakukan backup rutin seminggu sekali (misalnya hari Minggu oleh Anak).

### Cara 1: Lewat Terminal (`mysqldump`)
Sesuaikan lokasi `mysqldump.exe` (XAMPP biasanya `C:\xampp\mysql\bin\mysqldump.exe`, Laragon di `C:\laragon\bin\mysql\mysql-...\bin\mysqldump.exe`):

**Backup:**
```powershell
$tanggal = Get-Date -Format "yyyy-MM-dd"
C:\xampp\mysql\bin\mysqldump.exe -u root toko_plastik > "backup_toko_plastik_$tanggal.sql"
```

**Restore:**
```powershell
Get-Content "backup_toko_plastik_2026-12-21.sql" | C:\xampp\mysql\bin\mysql.exe -u root toko_plastik
```

### Cara 2: Lewat phpMyAdmin / HeidiSQL
- **Backup**: Buka database `toko_plastik` → klik tab **Export** → pilih format **SQL** → klik **Go / Ekspor** → simpan file `.sql` ke Google Drive atau flashdisk.
- **Restore**: Buat database `toko_plastik` → klik tab **Import** → pilih file `.sql` backup → klik **Go / Impor**.

> **Catatan**: Jangan lupa ikut menyalin folder `backend/uploads/nota/` saat backup penuh agar foto-foto nota tetap aman.
