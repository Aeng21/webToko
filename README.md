# Aplikasi Pencatatan Keuangan Toko Berkah Jaya (toko plastik, versi sederhana)

Aplikasi web untuk mencatat uang toko plastik di pasar tradisional (Tahap 1, tanpa AI).
Konsep: **Kantong & Mutasi** dan **Metode Laba Kotor** (`02_SOLUSI_TOKO.md`, `03_PEGANGAN_METODE_LABA_KOTOR.txt`).

- Panduan untuk pengguna toko: **`MANUAL_BOOK_APLIKASI_TOKO.txt`**
- Versi lama buatan Antigravity tersimpan di git tag `v1-antigravity` (`git checkout v1-antigravity`).

## Teknologi
- **Backend** `backend/`: Node.js + Express 5 + TypeScript + MySQL (`mysql2/promise`, SQL murni) + Zod. Port `3001`.
- **Frontend** `frontend/`: Vite Multi-Page App, satu HTML per halaman + Vanilla TypeScript, CSS sendiri (tanpa CDN). Port `2000`.
- **Database**: MySQL `toko_plastik_v2`, zona waktu Asia/Jakarta, semua uang `INT` Rupiah.
- **Test**: Vitest (`backend/tests/`).
- Tanpa login. Jangan dibuka ke internet, cukup di Wi-Fi rumah/toko.

## Cara install (sekali saja)
1. Jalankan MySQL (XAMPP / Laragon), port `3306`.
2. Buat file pengaturan backend:
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
   Isi `DB_PASSWORD` kalau MySQL memakai password.
3. Pasang dependensi:
   ```powershell
   npm install
   npm install --prefix backend
   npm install --prefix frontend
   ```
4. Buat tabel:
   ```powershell
   npm run db:migrate
   ```
   (Atau impor `database.sql` lewat phpMyAdmin.)
5. *(Tidak wajib)* isi 3 contoh barang + 2 contoh supplier untuk mencoba: `npm run db:seed`

## Menjalankan
```powershell
npm run dev
```
- Di laptop: buka **http://localhost:2000**
- Di HP (Wi-Fi yang sama): buka **http://IP-LAPTOP:2000**. Lihat IP laptop dengan `ipconfig` (IPv4 Address, mis. `192.168.1.5`).
  Kalau tidak bisa dibuka, izinkan Node.js di Windows Firewall (jaringan Private).

## Perintah lain
```powershell
npm test           # unit test rumus (penjualan 1,5 juta, margin 24%, laba 372 ribu, dll)
npm run build      # cek TypeScript + build frontend
```

## Halaman
| Halaman | File | Untuk |
|---|---|---|
| Beranda | `index.html` | Menu, penjualan terakhir, hari belum ditutup, utang jatuh tempo, uang sekarang |
| Tutup Hari | `tutup-hari.html` | Setiap malam: uang pagi, uang keluar, setoran, QRIS → penjualan |
| Laporan | `laporan.html` | Mingguan/bulanan: uang masuk, keluar, jadi barang, perkiraan untung & nilai barang |
| Barang & Harga | `barang.html` | Harga modal & jual, riwayat harga |
| Supplier & Utang | `supplier.html` | Sisa utang, jatuh tempo, riwayat |
| Stok Opname | `stok-opname.html` | Nilai barang hasil hitung, selisih dengan perkiraan |
| Data Lama | `data-lama.html` | Setoran dari buku Ibu |
| Cetak Harga | `cetak-harga.html` | Daftar harga A4 untuk ditempel |

## Struktur kode (pola template `viteTS/`)
```
backend/
  sql/schema.sql                 semua tabel
  src/server.ts                  helmet, cors, rate limit, 404, error handler
  src/config/database.ts         pool mysql2
  src/routes/xxxRoutes.ts        alamat URL -> controller
  src/controllers/xxxController.ts  class static + validasi Zod
  src/models/xxxModel.ts         class static + SQL murni
  src/models/ringkasanModel.ts   ambil data lalu hitung pakai rumus
  src/models/services/           RUMUS (fungsi murni, ada unit test)
  tests/rumus.test.ts
frontend/
  <halaman>.html                 tampilan + <style> khusus halaman
  src/<halaman>.ts               5 bagian: DOM, API, UI, event, inisialisasi
  src/layout.ts                  sidebar (buka/tutup), header, footer, dipasang otomatis
  src/umum.ts, src/umum.css      fungsi & gaya dasar yang dipakai semua halaman
```

## Rumus (di `backend/src/models/services/`)
| File | Rumus |
|---|---|
| `penjualanService.ts` | penjualan tunai = (setoran + receh malam) − (receh kemarin + bawa pagi) + uang keluar dari laci (selain retur); total = tunai + QRIS |
| `labaService.ts` | margin tertimbang bobot kulakan (3 bulan terakhir); HPP = penjualan × (1 − margin); laba kotor/bersih |
| `saldoService.ts` | uang di Ibu = awal + setoran − bawa pagi − keluar dari uang di rumah; laci = receh terakhir |
| `utangService.ts` | sisa utang per supplier; jatuh tempo terdekat (bayar melunasi utang paling lama dulu) |
| `stokService.ts` | nilai barang = stok opname terakhir + kulakan sejak itu − HPP sejak itu |

## Database (`backend/sql/schema.sql`)
`pengaturan_awal`, `tutup_hari` (kolom `data_lama`), `kejadian` (uang keluar: jenis, dari/ke kantong, `sumber`, `status`),
`kulakan_detail`, `supplier`, `barang`, `riwayat_harga`, `stok_opname`, `log_cerita_ai` (kosong, untuk Tahap 2 AI).

Jenis kejadian: `KULAKAN_TUNAI`, `KULAKAN_UTANG`, `BAYAR_UTANG`, `BIAYA_TOKO`, `PRIVE`, `RETUR`.
Kantong: `LACI`, `KAS_IBU` (uang di rumah), `UTANG_SUPPLIER`, `BARANG`, `BIAYA_TOKO`, `PRIVE`, `PEMBELI`.
Uang dibawa pagi & setoran malam disimpan di `tutup_hari`, bukan di `kejadian`.

## Batasan
- Kasbon pembeli tidak dicatat (keputusan pengguna). Pelunasan kasbon tunai ikut terhitung sebagai penjualan hari itu.
- Untung dan nilai barang adalah **perkiraan**. Penjualan pasti **selama semua uang keluar tercatat**.
- Nilai barang baru bisa dihitung setelah stok opname pertama.
