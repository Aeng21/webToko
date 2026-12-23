# Prompt untuk Antigravity

> **SUDAH TIDAK DIPAKAI (2026-12-23).** Aplikasi dibuat ulang memakai gaya template `viteTS/`.
> Lihat `README.md` dan `RENCANA_BUAT_ULANG.md` bagian 5. File ini disimpan hanya sebagai arsip.

> Cara pakai: buka folder proyek ini di Antigravity, lalu salin **seluruh isi di dalam kotak di bawah** ke agent.
> Prompt ini hanya untuk **Tahap 1 (aplikasi inti, tanpa AI)**. Tahap AI dibuat terpisah nanti.
> Saran: minta agent membuat rencana dulu (Planning mode), cek rencananya, baru izinkan mulai menulis kode.

---

```text
Kamu akan membangun aplikasi web pencatatan uang untuk sebuah toko plastik di pasar tradisional.

## Baca dulu
Sebelum menulis kode, baca file berikut di folder ini:
- 01_MASALAH_TOKO.md  : kondisi toko dan masalahnya
- 02_SOLUSI_TOKO.md   : rancangan solusi (ACUAN UTAMA)
- 03_PEGANGAN_METODE_LABA_KOTOR.txt : cara menghitung perkiraan laba
Abaikan folder arsip/.

Yang dikerjakan sekarang hanya TAHAP 1 di 02_SOLUSI_TOKO.md bagian 11:
aplikasi inti tanpa AI. Semua input lewat form.

## Pengguna
- Ibu: pengguna utama. Paham komputer, tapi bukan orang teknis. Lebih sering pakai HP.
- Anak: admin, mengisi data mingguan.
- Ayah TIDAK memakai aplikasi ini.

## Teknologi (WAJIB, jangan diganti)
- Node.js + Express + TypeScript.
- Pola arsitektur MVC klasik dengan server-side rendering:
  halaman HTML dibuat oleh server memakai template EJS.
  JANGAN membuat aplikasi frontend terpisah (tidak pakai React/Vue/Angular, tidak SPA).
- Database: MySQL. Pakai ORM (Prisma atau Sequelize) dan migrasi.
- Satu aplikasi saja, struktur folder:
    src/
      models/        -> definisi tabel + logika data dan rumus
                        (rumus penjualan & perkiraan laba ada di sini atau di
                         src/models/services/, BUKAN di controller atau view)
      views/         -> template EJS (layouts/, partials/, dan satu folder per fitur)
      controllers/   -> satu controller per fitur: terima request, panggil model,
                        render view. Controller harus tipis.
      routes/        -> pemetaan URL ke controller
      middlewares/   -> login, validasi, upload
      public/        -> CSS, gambar, JS kecil (misalnya Chart.js untuk grafik)
      app.ts         -> setup Express
    tests/
- Form memakai POST biasa + redirect (pola Post/Redirect/Get). JavaScript di browser
  hanya untuk hal kecil (format angka saat mengetik, grafik, konfirmasi hapus).
- CSS: boleh pakai framework CSS ringan (misalnya Bootstrap atau Pico.css), mobile-first.
- Login sederhana dengan session (username + password, di-hash). Hanya 2 akun: ibu dan anak.
- Zona waktu Asia/Jakarta. Semua uang disimpan sebagai INTEGER rupiah (jangan float).

## Konsep inti: kantong dan mutasi
Semua uang toko ada di "kantong":
- LACI, KAS_IBU, QRIS            : kantong uang
- BARANG                          : uang yang sudah jadi stok
- UTANG_SUPPLIER (per supplier)   : kulakan yang belum dibayar
- KASBON (per pembeli, opsional)  : pembeli yang belum bayar
Tujuan akhir uang keluar: BIAYA_TOKO dan PRIVE.

Setiap kejadian disimpan sebagai satu baris "kejadian" dengan kolom kurang lebih:
id, tanggal, jenis, jumlah, dari_kantong, ke_kantong, supplier_id?, pembeli_id?,
kategori?, catatan?, jatuh_tempo?, foto_nota?, sumber (form/suara/teks), dibuat_oleh, dibuat_pada.

Jenis kejadian dan arah uangnya (lihat 02_SOLUSI_TOKO.md bagian 3):
- BAWA_PAGI          : KAS_IBU -> LACI
- SETORAN_MALAM      : LACI -> KAS_IBU
- KULAKAN_TUNAI      : LACI atau KAS_IBU -> BARANG
- KULAKAN_UTANG      : UTANG_SUPPLIER -> BARANG (utang supplier bertambah, uang tidak berkurang)
- BAYAR_UTANG        : LACI atau KAS_IBU -> UTANG_SUPPLIER (utang berkurang)
- BIAYA_TOKO         : LACI atau KAS_IBU -> BIAYA_TOKO
- PRIVE              : LACI atau KAS_IBU -> PRIVE
- RETUR              : uang keluar dari LACI ke pembeli (hanya informasi, lihat rumus)
- KASBON_BARU        : pembeli membawa barang tanpa bayar (opsional)
- PELUNASAN_KASBON   : KASBON -> LACI (opsional)
- QRIS_MASUK         : penjualan lewat QRIS -> QRIS
Form harus menampilkan hanya pilihan "dari kantong" yang masuk akal untuk tiap jenis.

## Tutup Hari (fitur terpenting)
Satu record per tanggal: uang_dibawa_pagi, setoran_malam, receh_ditinggal
(default = receh_ditinggal hari sebelumnya), status (terbuka/ditutup).

Rumus penjualan (HARUS persis seperti ini):
  laci_awal  = receh_ditinggal_kemarin + uang_dibawa_pagi
  laci_akhir = setoran_malam + receh_ditinggal_hari_ini
  keluar_dari_laci = jumlah semua kejadian hari itu yang dari_kantong = LACI,
                     KECUALI SETORAN_MALAM dan KECUALI RETUR
  uang_masuk_laci  = laci_akhir - laci_awal + keluar_dari_laci
  penjualan_tunai  = uang_masuk_laci - pelunasan_kasbon_ke_laci
  penjualan_total  = penjualan_tunai + qris_masuk + kasbon_baru
Retur tidak ditambahkan kembali karena sudah mengurangi isi laci (hasilnya penjualan bersih).
Tampilkan rincian perhitungan ini di layar Tutup Hari dengan bahasa sederhana,
supaya ibu bisa melihat dari mana angka penjualan berasal.
Kalau hasilnya negatif, beri peringatan: "Kemungkinan ada uang keluar yang belum dicatat."
Hari tanpa Tutup Hari ditandai "belum lengkap" di laporan.

## Fitur Tahap 1
1. Tutup Hari (lihat di atas), sekaligus daftar dan form kejadian hari itu.
2. Catat Kejadian: form per jenis, bisa unggah foto nota. Bisa ubah/hapus.
3. Supplier dan Utang: daftar supplier, total utang, sisa per supplier, riwayat kulakan
   utang dan pembayaran, jatuh tempo. Di beranda tampilkan utang yang jatuh tempo
   dalam 7 hari.
4. Kasbon Pembeli (opsional, boleh disembunyikan lewat pengaturan).
5. Daftar Barang: nama, kategori, satuan, harga_modal, harga_jual, riwayat perubahan harga.
   Bisa impor dari CSV.
6. Laporan harian / mingguan / bulanan:
   - uang masuk: penjualan tunai, QRIS, total
   - uang keluar dipisah per jenis: kulakan tunai, bayar utang, biaya toko, prive, retur
   - uang yang jadi barang: kulakan tunai + kulakan utang
   - sisa utang supplier dan kasbon
   - saldo tiap kantong uang (LACI, KAS_IBU, QRIS)
   - perkiraan laba (lihat di bawah), SELALU diberi label "perkiraan"
   - prive ditampilkan terpisah
   Ada grafik sederhana penjualan per hari.
7. Perkiraan laba (metode laba kotor, 03_PEGANGAN_METODE_LABA_KOTOR.txt):
   margin_barang = (harga_jual - harga_modal) / harga_jual
   bobot_barang  = nilai kulakan barang itu / total nilai kulakan (periode pengaturan,
                   default 3 bulan terakhir). Kalau belum ada data kulakan per barang,
                   pakai rata-rata biasa dan tampilkan keterangannya.
   margin_rata2  = jumlah(margin_barang x bobot_barang)
   hpp_perkiraan = penjualan_total x (1 - margin_rata2)
   laba_kotor    = penjualan_total - hpp_perkiraan
   laba_bersih   = laba_kotor - biaya_toko
   Ibu juga bisa mengisi margin rata-rata secara manual di pengaturan (menimpa hitungan).
   Untuk tahap 1, kejadian kulakan boleh punya rincian barang opsional
   (barang_id, jumlah, harga_satuan) supaya bobot bisa dihitung.
8. Stok Opname: isi tanggal dan nilai stok hasil hitung. Perkiraan nilai barang =
   nilai opname terakhir + kulakan sejak itu - hpp_perkiraan sejak itu.
   Tampilkan selisih antara perkiraan dan hasil opname.
9. Data Lama: input cepat banyak tanggal sekaligus (tanggal + setoran malam) dari buku
   ibu. Ditandai "data lama" dan tidak dipakai menghitung penjualan pasti.
10. Impor QRIS dari file CSV (buat format kolom yang fleksibel: pilih kolom tanggal
    dan jumlah saat impor).
11. Cetak Daftar Harga: halaman siap cetak (A4), dikelompokkan per kategori,
    huruf besar, hanya nama barang dan harga jual. Untuk ditempel di toko.
12. Ekspor laporan ke CSV/Excel.

## Persiapan Tahap 2 (AI) - jangan dibuat sekarang, cukup siapkan tempatnya
- Kolom "sumber" di tabel kejadian.
- Kejadian punya status: draf / terkonfirmasi. Laporan hanya menghitung yang terkonfirmasi.
- Endpoint kosong POST /api/parse-cerita yang menerima teks dan mengembalikan
  daftar kejadian draf. Untuk sekarang kembalikan array kosong.
  Nanti diisi layanan Python terpisah.
- Simpan teks/rekaman cerita asli beserta hasil koreksi ibu (untuk data latih nanti).

## Tampilan
- Bahasa Indonesia sederhana. Jangan pakai istilah akuntansi tanpa penjelasan.
  Contoh: tulis "Uang untuk pribadi (makan, rokok)" bukan hanya "Prive".
- Mobile-first: tombol besar, huruf mudah dibaca, form pendek.
- Format angka Rupiah: Rp1.380.000. Input angka boleh diketik "1380000" atau "1.380.000".
- Beranda: ringkasan hari ini, tombol besar "Tutup Hari", utang yang hampir jatuh tempo,
  hari yang belum ditutup.
- Bedakan jelas angka PASTI dan angka PERKIRAAN (misalnya label atau warna berbeda).

## Kualitas
- Buat unit test untuk rumus penjualan (termasuk kasus retur, kasbon, QRIS,
  kulakan utang, dan prive dari KAS_IBU) dan rumus perkiraan laba.
  Gunakan contoh angka di 02_SOLUSI_TOKO.md bagian 4: hasil penjualan tunai harus 1.500.000.
- Buat data contoh (seed) 2 minggu supaya laporan bisa langsung dicoba.
- Tulis README: cara instal, menjalankan, dan backup database.

## Cara kerja
1. Buat rencana implementasi dan skema database dulu, tunjukkan ke saya sebelum coding.
2. Kerjakan bertahap: database + Tutup Hari + Catat Kejadian dulu, lalu utang,
   lalu laporan, lalu sisanya.
3. Setelah tiap bagian selesai, jalankan test dan tunjukkan hasilnya.
4. Kalau ada aturan yang tidak jelas, tanyakan ke saya. Jangan menebak.
```
