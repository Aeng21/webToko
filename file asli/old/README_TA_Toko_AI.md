# Sistem Manajemen Persediaan dan Keuangan Toko + AI

## 1. Gambaran Proyek

Proyek ini adalah aplikasi web **mobile-first** untuk membantu toko dengan ratusan variasi barang yang dikelola langsung oleh pemilik toko.

Aplikasi **bukan POS/kasir** dan **tidak mencatat transaksi satu per satu per pembeli**.

Fokus sistem:

1. Membantu pemilik toko mengelola persediaan.
2. Membantu menentukan barang mana yang perlu dicek terlebih dahulu.
3. Membantu melihat barang cepat, sedang, lambat, dan hampir tidak bergerak.
4. Membantu membuat rekomendasi restock.
5. Membantu pencatatan uang harian tanpa harus mencatat setiap pembeli.
6. Menghitung laba kotor pada periode ketika data persediaan cukup lengkap.
7. Menyediakan komponen AI/ML yang belajar dari riwayat stok dan transaksi agregat.

Nama kerja proyek:

> **Sistem Manajemen Persediaan dan Keuangan Toko Berbasis Web dengan AI untuk Prioritas Pengecekan Stok dan Rekomendasi Restock**

---

# 2. Masalah Nyata yang Diselesaikan

Kondisi toko:

- Produk berjumlah ratusan.
- Satu produk bisa memiliki satuan yang berbeda, misalnya pcs, bungkus, bal, lusin, dan sebagainya.
- Ayah menjaga toko seorang diri.
- Ayah lebih nyaman menggunakan HP daripada laptop.
- Saat toko ramai, ayah tidak mungkin mencatat barang setiap kali ada pembeli.
- Barang dapat diretur oleh pelanggan.
- Tidak semua penjualan dapat dicatat per item.
- Ibu lebih fokus pada pemasukan dan pengeluaran.
- Toko membutuhkan informasi barang yang cepat laku, lambat laku, hampir habis, dan perlu dipasok.
- Pengelola tidak ingin dipaksa mengikuti workflow supermarket.

Kesimpulan desain:

> Sistem harus menyesuaikan cara kerja toko, bukan memaksa toko mengikuti sistem kasir digital.

---

# 3. Prinsip Utama Sistem

## 3.1 Tidak ada pencatatan setiap pembeli

Jangan membuat alur:

`Pembeli -> pilih produk -> input jumlah -> checkout`

sebagai cara utama pencatatan.

Sistem tidak dirancang sebagai POS.

## 3.2 Ayah fokus pada stok

Ayah menggunakan HP untuk:

- melihat daftar barang yang perlu dicek;
- memasukkan hasil pengecekan stok;
- mencatat barang masuk;
- melakukan koreksi stok jika ada selisih;
- melihat rekomendasi restock.

## 3.3 Ibu fokus pada uang

Ibu menggunakan HP untuk:

- mencatat kas awal;
- mencatat kas akhir;
- mencatat uang keluar;
- mencatat uang masuk lain;
- mencatat penjualan non-tunai bila ada;
- melihat laporan harian dan periode.

## 3.4 AI tidak mengarang data

AI hanya bekerja berdasarkan data yang tersedia.

Pada awal penggunaan, sistem belum memiliki pola. Sistem menggunakan data awal dari pengguna dan aturan dasar. Setelah histori bertambah, model dapat digunakan untuk membuat rekomendasi yang lebih baik.

---

# 4. Alur Besar Sistem

```text
                    APLIKASI TOKO
                         |
             +-----------+-----------+
             |                       |
             v                       v
        MANAJEMEN STOK         MANAJEMEN UANG
             |                       |
             v                       v
      stok awal/akhir          kas awal/akhir
      barang masuk             uang keluar
      penyesuaian              uang masuk lain
             |                 penjualan non-tunai
             +-----------+-----------+
                         |
                         v
                    DATABASE
                         |
             +-----------+-----------+
             |                       |
             v                       v
        ANALISIS STOK            ANALISIS KAS
             |                       |
             v                       v
        AI / ML ENGINE          LAPORAN KEUANGAN
             |
      +------+------+
      |             |
      v             v
prioritas cek   rekomendasi restock
```

---

# 5. Aktor Sistem

## 5.1 Ayah - Pengelola Stok

Kebutuhan utama:

- sederhana;
- cepat;
- mobile-first;
- tidak banyak mengetik;
- tidak perlu menginput setiap pembeli.

Fitur:

- Dashboard stok.
- Daftar "perlu dicek".
- Input stok hasil hitung.
- Input barang masuk.
- Riwayat pengecekan.
- Koreksi stok.
- Daftar prioritas restock.

## 5.2 Ibu - Pengelola Keuangan

Fitur:

- Kas awal.
- Kas akhir.
- Catatan uang keluar.
- Catatan uang masuk selain penjualan.
- Penjualan non-tunai.
- Pengembalian uang pelanggan.
- Laporan harian.
- Laporan mingguan/bulanan.
- Laporan penjualan.
- Laporan laba kotor jika data cukup.

## 5.3 Admin / Pengembang

Fitur:

- Manajemen user.
- Manajemen produk.
- Kategori.
- Satuan.
- Konversi satuan.
- Harga modal.
- Harga jual.
- Batas stok minimum.
- Waktu pasokan supplier.
- Konfigurasi metode analisis.
- Monitoring kualitas data.

---

# 6. Data Produk

Setiap produk minimal memiliki:

```text
id
kode_produk
nama_produk
kategori_id
satuan_dasar
stok_awal
harga_modal
harga_jual
stok_minimum
lead_time_hari
status_aktif
```

## 6.1 Satuan Dasar

Sistem harus memiliki **satu satuan dasar** untuk setiap produk.

Contoh:

```text
Produk: Styrofoam A
Satuan dasar: pcs

1 bungkus = 20 pcs
1 bal     = 200 pcs
```

Database menyimpan stok dalam satuan dasar:

```text
200 pcs
```

UI dapat menampilkan:

```text
1 bal
```

atau:

```text
10 bungkus
```

tergantung konfigurasi.

Jangan menyimpan angka `20` tanpa konteks satuan.

---

# 7. Cara Sistem Mengetahui Barang Keluar

Karena transaksi per pembeli tidak dicatat, sistem memakai pendekatan perubahan stok.

Rumus:

```text
Barang Keluar =
Stok Awal
+ Barang Masuk
- Stok Akhir
+/- Penyesuaian
```

Contoh:

```text
Stok awal      100 pcs
Barang masuk    20 pcs
Stok akhir      80 pcs

Barang keluar = 100 + 20 - 80
              = 40 pcs
```

Angka ini berarti **40 pcs keluar dalam periode antara dua pengecekan stok**, bukan 40 pcs dari satu pembeli tertentu.

---

# 8. Cara Menangani Barang Cepat dan Lambat

Sistem tidak boleh hanya fokus pada barang cepat.

Setiap produk memiliki pola pergerakan:

```text
Cepat
Sedang
Lambat
Hampir tidak bergerak
```

## 8.1 Contoh

### Barang A

```text
100 -> 70 -> 40 -> 10
```

Pergerakannya cepat.

### Barang B

```text
100 -> 95 -> 91 -> 88
```

Pergerakannya lambat.

### Barang C

```text
100 -> 100 -> 99 -> 99
```

Hampir tidak bergerak.

Barang C tetap masuk sistem. Hanya saja frekuensi pengecekannya dapat dibuat lebih rendah.

---

# 9. Bagaimana Sistem Menentukan Barang yang Harus Dicek?

Ini terdiri dari dua tahap.

## 9.1 Tahap awal / cold start

Pada awal penggunaan sistem belum mempunyai histori.

Karena itu sistem meminta informasi awal, misalnya:

- apakah barang sering dicari;
- apakah barang penting;
- perkiraan pergerakan;
- stok minimum;
- lead time supplier.

Pengguna dapat memberi kategori awal:

```text
TINGGI
SEDANG
RENDAH
```

Selain itu sistem dapat membuat daftar awal berdasarkan:

- stok mendekati minimum;
- barang yang dianggap penting;
- barang yang memiliki lead time lama;
- barang yang dipilih pengguna sebagai prioritas.

Jadi sistem **tidak berpura-pura sudah pintar sejak hari pertama**.

## 9.2 Setelah histori mulai terkumpul

Sistem mulai melihat:

- seberapa cepat stok berkurang;
- jumlah barang keluar dalam periode;
- frekuensi barang bergerak;
- stok saat ini;
- waktu sejak terakhir dihitung;
- seberapa sering stok fisik berbeda dengan stok sistem;
- lead time supplier;
- stok minimum.

Lalu sistem menghasilkan **skor prioritas pengecekan**.

Contoh konsep skor:

```text
Prioritas =
kecepatan_pergerakan
+ risiko_stok_rendah
+ lama_tidak_dicek
+ risiko_selisih
+ lead_time
```

Bobot harus disimpan dalam konfigurasi agar dapat diuji.

### Contoh hasil:

```text
1. Styrofoam A    PRIORITAS TINGGI
2. Plastik B      PRIORITAS TINGGI
3. Gelas C        PRIORITAS SEDANG
4. Barang D       PRIORITAS RENDAH
```

Tujuan skor ini bukan menghitung laba. Tujuannya menentukan **barang mana yang sebaiknya diperiksa lebih dahulu**.

---

# 10. AI / ML

## 10.1 Peran AI

AI/ML digunakan untuk membantu:

1. mengklasifikasikan pergerakan barang;
2. menganalisis pola penggunaan/penjualan;
3. memperkirakan kebutuhan barang pada periode berikutnya;
4. membantu menentukan prioritas pengecekan;
5. memberi rekomendasi restock.

## 10.2 Cold Start

Saat data belum cukup:

```text
aturan dasar + input manusia
```

digunakan terlebih dahulu.

Setelah data cukup:

```text
histori -> feature engineering -> model -> prediksi -> rekomendasi
```

## 10.3 Model yang disarankan

Arsitektur dapat menggunakan:

```text
Backend utama:
TypeScript + Express

Database:
MySQL

AI/ML:
Python service
```

Python bukan backend utama. Python hanya dipakai untuk model jika diperlukan.

Model dapat dimulai dengan baseline sederhana, misalnya:

- rule-based scoring;
- moving average;
- klasifikasi fast/medium/slow;
- Random Forest / model regresi sebagai eksperimen lanjutan.

Jangan langsung memilih model rumit sebelum data nyata tersedia.

---

# 11. Rekomendasi Restock

Tujuan:

> menentukan barang yang paling perlu dipasok, bukan sekadar barang yang paling laku.

Faktor yang dapat digunakan:

- stok sekarang;
- rata-rata barang keluar;
- prediksi kebutuhan;
- stok minimum;
- lead time supplier;
- tingkat kepentingan barang;
- pola permintaan;
- tren penjualan;
- stok yang sedang dipesan tetapi belum datang.

Contoh:

```text
Styrofoam A
Stok sekarang: 20
Pergerakan: tinggi
Lead time: 3 hari
Prediksi kebutuhan: 80
-> Prioritas restock tinggi
```

Sebaliknya:

```text
Barang X
Stok sekarang: 150
Pergerakan: sangat rendah
Prediksi kebutuhan: 10
-> Belum diprioritaskan
```

---

# 12. Perbedaan "Prioritas Cek" dan "Prioritas Restock"

Ini dua hal yang berbeda.

## Prioritas Cek

Pertanyaan:

> "Barang apa yang perlu saya hitung sekarang?"

## Prioritas Restock

Pertanyaan:

> "Barang apa yang sebaiknya saya beli dari supplier?"

Contoh:

```text
Barang A:
stok masih 100
tetapi data stok belum dicek 30 hari
-> prioritas cek tinggi
-> belum tentu prioritas restock

Barang B:
stok tinggal 5
dan cepat bergerak
-> prioritas cek tinggi
-> prioritas restock tinggi
```

---

# 13. Sistem Keuangan Harian

Sistem tidak meminta ibu mencatat setiap pembeli.

Pada akhir hari, ibu melakukan penutupan kas.

Data minimum:

```text
Kas awal
Kas akhir
Pengeluaran tunai
Pemasukan tunai selain penjualan
Penjualan non-tunai
Pengembalian uang pelanggan
```

## 13.1 Kas Awal

Uang yang ada di laci sebelum toko mulai digunakan.

Contoh:

```text
Kas awal = Rp300.000
```

## 13.2 Kas Akhir

Uang fisik yang ada di laci ketika toko selesai.

Contoh:

```text
Kas akhir = Rp2.650.000
```

## 13.3 Cara menghitung penjualan tunai

Jika seluruh perubahan kas sudah dicatat:

```text
Penjualan tunai =
Kas akhir
- Kas awal
- Pemasukan tunai selain penjualan
+ Pengeluaran tunai
+ Pengembalian uang pelanggan
```

Contoh:

```text
Kas awal                     Rp300.000
Kas akhir                  Rp2.650.000
Pemasukan lain               Rp0
Pengeluaran tunai          Rp500.000
Pengembalian pelanggan      Rp50.000

Penjualan tunai
= 2.650.000 - 300.000 - 0 + 500.000 + 50.000
= Rp2.900.000
```

Rumus harus diterapkan berdasarkan jenis transaksi kas yang benar.

Jika ada penjualan melalui transfer/QR, masukkan terpisah.

```text
Total penjualan =
Penjualan tunai
+ Penjualan non-tunai
- Retur penjualan
```

---

# 14. Perbedaan Penjualan, Kas, dan Laba

Jangan menyamakan ketiganya.

## Penjualan

Jumlah nilai barang/jasa yang terjual dalam periode.

## Kas

Uang yang benar-benar masuk/keluar.

## Laba kotor

Penjualan dikurangi modal barang yang terjual.

Contoh:

```text
Penjualan = Rp8.000.000
Modal barang terjual = Rp6.000.000

Laba kotor = Rp2.000.000
```

---

# 15. Perhitungan Laba Kotor

Karena sistem bukan POS, laba kotor sebaiknya dihitung **per periode**, misalnya mingguan atau bulanan, bukan dipaksakan menjadi angka pasti setiap hari.

Rumus persediaan periodik:

```text
HPP / COGS =
Persediaan Awal
+ Pembelian Bersih
- Persediaan Akhir
```

Kemudian:

```text
Laba Kotor =
Penjualan Bersih
- HPP
```

## Contoh

```text
Persediaan awal       Rp10.000.000
Pembelian bersih       Rp4.000.000
Persediaan akhir       Rp8.000.000

HPP = 10.000.000 + 4.000.000 - 8.000.000
    = Rp6.000.000
```

Misalnya:

```text
Penjualan bersih = Rp8.000.000

Laba kotor = 8.000.000 - 6.000.000
           = Rp2.000.000
```

## Penting

Barang yang jarang laku **tetap dihitung**.

Barang yang masih tersisa di toko masuk ke `Persediaan Akhir`, sehingga modalnya belum dianggap sebagai HPP.

Jadi sistem tidak hanya menghitung barang yang cepat laku.

---

# 16. Mengapa Laba Kotor Harian Tidak Selalu Bisa Akurat?

Karena sistem tidak mengetahui transaksi tiap pembeli.

Contoh:

```text
Hari ini penjualan = Rp2.500.000
```

Tetapi sistem tidak tahu dengan pasti:

```text
barang A terjual berapa
barang B terjual berapa
barang C terjual berapa
```

Maka HPP harian per item tidak diketahui dengan presisi.

Solusi:

- gunakan laporan kas harian;
- gunakan stok periodik;
- hitung laba kotor pada periode dengan persediaan awal dan akhir yang sudah dihitung;
- tampilkan sebagai **estimasi** apabila kualitas data belum cukup;
- jangan menampilkan angka "pasti" bila input belum lengkap.

---

# 17. Stock Opname / Pengecekan Stok

Ada dua tujuan:

## Pengecekan rutin

Dilakukan pada barang yang dipilih sistem.

Contoh:

```text
Hari ini:
10 barang prioritas
```

## Pengecekan periode

Dilakukan lebih lengkap untuk penilaian persediaan dan laporan.

Untuk perhitungan laba periode:

```text
Persediaan awal
+
Pembelian
-
Persediaan akhir
```

nilai persediaan harus cukup lengkap.

---

# 18. Barang Rusak, Hilang, dan Return

Sistem harus menyediakan penyesuaian.

Jenis:

```text
RETUR PELANGGAN
BARANG RUSAK
BARANG HILANG
KOREKSI STOK
SALAH HITUNG
```

Contoh:

```text
Stok sistem = 80
Stok fisik = 77

Penyesuaian = -3
Alasan = barang rusak
```

Setiap perubahan harus memiliki:

```text
tanggal
produk
jumlah
jenis
alasan
user
```

---

# 19. Barang Masuk

Barang dari supplier harus dicatat karena mempengaruhi:

- stok;
- nilai persediaan;
- harga modal;
- analisis restock;
- laba kotor.

Data minimal:

```text
tanggal
supplier
produk
jumlah
satuan
harga beli
total
```

Jika harga beli berubah, sistem harus menyimpan histori harga.

---

# 20. Harga Modal

Jangan hanya menyimpan satu harga modal tanpa histori.

Contoh:

```text
1 Januari  = Rp5.000
20 Januari = Rp5.500
5 Februari = Rp5.200
```

Sistem perlu memiliki riwayat pembelian.

Untuk MVP, gunakan metode biaya yang konsisten, misalnya **weighted average** untuk membantu penilaian persediaan.

Metode akuntansi final harus disepakati dengan dosen/pembimbing dan disesuaikan dengan kebutuhan toko.

---

# 21. Dashboard Ayah

Halaman utama mobile:

```text
--------------------------------
TOKO

Stok yang perlu dicek: 8

[ Cek Sekarang ]

PRIORITAS RESTOCK
1. Styrofoam A
2. Plastik B
3. Gelas C

BARANG CEPAT BERGERAK
A
B
C

BARANG LAMBAT
X
Y
Z
--------------------------------
```

Jangan membuat dashboard penuh tabel desktop.

Fokus pada informasi yang perlu diketahui saat bekerja.

---

# 22. Dashboard Ibu

```text
--------------------------------
KEUANGAN

Penjualan hari ini
Rp2.500.000

Uang keluar
Rp1.200.000

Saldo kas akhir
Rp1.300.000

[ Tutup Kas ]

LAPORAN
Hari ini
Minggu ini
Bulan ini

LABA KOTOR
Gunakan periode yang datanya lengkap
--------------------------------
```

---

# 23. Arsitektur Teknis

## Frontend

Disarankan:

```text
HTML
CSS
TypeScript
Vite
```

Frontend mobile-first dan responsive.

## Backend

```text
Node.js
Express
TypeScript
```

Backend menyediakan REST API.

Contoh:

```text
/api/auth
/api/users
/api/products
/api/categories
/api/units
/api/suppliers
/api/purchases
/api/stock
/api/stock-counts
/api/adjustments
/api/cash
/api/sales-summary
/api/reports
/api/ai
```

## Database

```text
MySQL
```

## AI Service

Opsional/terpisah:

```text
Python
FastAPI
scikit-learn
```

Peran Python hanya untuk model AI/ML.

```text
Frontend
   |
   v
Express + TypeScript
   |
   +----> MySQL
   |
   +----> Python AI Service
```

Dengan demikian TypeScript tetap menjadi backend utama dan Python menjadi alat AI.

---

# 24. Struktur Folder yang Disarankan

```text
toko-management/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── types/
│   │   └── server.ts
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── services/
│   │   ├── utils/
│   │   └── types/
│   ├── index.html
│   └── package.json
│
├── ai-service/
│   ├── app/
│   ├── models/
│   ├── training/
│   ├── data/
│   └── requirements.txt
│
├── database/
│   ├── migrations/
│   └── seeds/
│
├── docs/
│
└── README.md
```

---

# 25. Database Minimal

Tabel awal:

```text
users
roles

categories
units
product_units
products

suppliers
purchases
purchase_items

stock_counts
stock_count_items
stock_adjustments
stock_movements

cash_reports
cash_movements
sales_summaries

ai_predictions
ai_recommendations
```

Tambahkan tabel secara bertahap. Jangan membuat seluruh tabel sekaligus jika fitur belum membutuhkan.

---

# 26. Contoh Relasi Utama

```text
categories
    |
    +----< products

products
    |
    +----< product_units
    |
    +----< purchase_items
    |
    +----< stock_count_items
    |
    +----< stock_movements
    |
    +----< stock_adjustments

suppliers
    |
    +----< purchases
              |
              +----< purchase_items

cash_reports
    |
    +----< cash_movements

users
    |
    +----< stock_counts
    |
    +----< cash_reports
```

---

# 27. Hal yang Sengaja Tidak Dibuat di MVP

Jangan memasukkan semua fitur ini di awal:

- POS per pembeli.
- Barcode wajib.
- Voice sebagai metode utama.
- Computer vision penghitung barang.
- Chatbot AI yang tidak punya fungsi nyata.
- E-commerce.
- Pembayaran online kompleks.
- Multi-cabang.
- Akuntansi penuh.
- Forecasting yang terlalu kompleks.

Fitur tersebut dapat menjadi pengembangan setelah sistem inti stabil.

---

# 28. Urutan Pengerjaan

## Fase 1 - Fondasi

- project setup;
- Express + TypeScript;
- MySQL;
- environment config;
- error handling;
- routing;
- controller;
- model.

## Fase 2 - Produk

- kategori;
- satuan;
- produk;
- konversi satuan;
- supplier.

## Fase 3 - Persediaan

- stok awal;
- barang masuk;
- pengecekan stok;
- penyesuaian;
- histori pergerakan.

## Fase 4 - Keuangan

- kas awal;
- kas akhir;
- cash movement;
- penjualan non-tunai;
- laporan harian.

## Fase 5 - Analitik dasar

- barang cepat;
- sedang;
- lambat;
- hampir tidak bergerak;
- stok minimum;
- prioritas pengecekan.

## Fase 6 - AI/ML

- kumpulkan histori;
- feature engineering;
- baseline;
- model;
- evaluasi;
- rekomendasi.

## Fase 7 - Laporan

- laporan stok;
- laporan pembelian;
- laporan penjualan;
- laporan kas;
- laba kotor periode.

## Fase 8 - Deployment

- production environment;
- database production;
- API;
- frontend;
- AI service;
- backup;
- logging.

---

# 29. Aturan Penting untuk Developer

1. Jangan mengubah proyek menjadi POS.
2. Jangan mengharuskan ayah memasukkan transaksi setiap pembeli.
3. Semua angka stok harus memiliki satuan yang jelas.
4. Semua perubahan stok harus bisa dilacak.
5. Jangan menyebut perubahan kas sebagai laba.
6. Jangan menyebut estimasi laba sebagai angka pasti.
7. Barang lambat tetap dihitung dalam persediaan.
8. AI tidak boleh mengarang alasan rekomendasi.
9. Semua rekomendasi AI harus dapat dijelaskan dengan data.
10. Utamakan penggunaan HP.
11. Desktop tetap tersedia untuk administrasi.
12. Gunakan TypeScript + Express sebagai backend utama.
13. MySQL adalah sumber data utama.
14. Python hanya sebagai service AI/ML jika memang diperlukan.
15. Buat sistem bertahap; jangan membangun semua fitur sekaligus.

---

# 30. Target Akhir MVP

Versi MVP dianggap berhasil bila:

### Ayah

Bisa membuka HP lalu mengetahui:

- barang apa yang harus dicek;
- stok terakhir;
- barang mana yang cepat/lambat;
- barang mana yang perlu dipasok.

### Ibu

Bisa menutup laporan harian dengan:

- kas awal;
- kas akhir;
- uang keluar;
- penjualan non-tunai;
- laporan penjualan;
- laporan kas.

### Sistem

Bisa:

- menghitung perubahan stok;
- menyimpan histori;
- menentukan prioritas cek;
- membuat rekomendasi restock;
- menghitung laba kotor periode jika data persediaan lengkap;
- menjelaskan dasar rekomendasinya.

---

# 31. Batasan Penelitian yang Harus Diakui

Aplikasi ini tidak dapat mengetahui secara tepat barang apa yang dibeli setiap pembeli karena transaksi tidak dicatat satu per satu.

Akibatnya:

- penjualan harian diketahui sebagai total, bukan detail per produk;
- barang keluar diketahui dari perubahan stok antar periode;
- laba kotor harian per produk tidak dapat dijamin presisi;
- laba kotor periode bergantung pada kualitas penghitungan stok awal dan akhir;
- rekomendasi AI bergantung pada jumlah dan kualitas histori.

Batasan ini bukan bug. Ini konsekuensi langsung dari metode pencatatan toko.

---

# 32. Fokus Penelitian yang Dapat Diangkat

Nilai utama proyek bukan sekadar:

> "membuat website inventory."

Fokus yang lebih spesifik:

> **bagaimana menentukan prioritas pengecekan persediaan pada toko dengan banyak variasi produk yang tidak menggunakan pencatatan transaksi per pembeli.**

Kemudian sistem menggunakan histori stok untuk:

```text
data stok
   ->
pola pergerakan
   ->
prioritas pengecekan
   ->
data semakin akurat
   ->
analisis permintaan
   ->
rekomendasi restock
```

AI/ML menjadi bagian dari proses pengambilan keputusan, bukan tempelan chatbot.

---

# 33. Contoh Hasil yang Diinginkan

```text
ANALISIS TOKO

Prioritas pengecekan:
1. Styrofoam A
2. Plastik B
3. Gelas C

Alasan Styrofoam A:
- pergerakan tinggi
- stok mendekati minimum
- belum dicek selama 3 hari
- lead time supplier 2 hari

Rekomendasi restock:
1. Styrofoam A
2. Plastik B

Barang lambat:
- Barang X
- Barang Y

Barang hampir tidak bergerak:
- Barang Z
```

Sistem harus mampu menjawab **"mengapa"**, bukan cuma menghasilkan angka.

---

# 34. Prinsip Terakhir

Tujuan proyek bukan membuat aplikasi yang paling rumit.

Tujuan proyek adalah membuat sistem yang:

```text
BENAR-BENAR DIPAKAI
        +
DATANYA MASUK AKAL
        +
AI PUNYA FUNGSI NYATA
        +
BISA DIUKUR
        +
BISA DIKEMBANGKAN SETELAH TA
```

