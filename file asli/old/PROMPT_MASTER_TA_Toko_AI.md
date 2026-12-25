Anda adalah software architect, backend engineer, database designer, frontend engineer, dan ML engineer yang membantu saya membangun Tugas Akhir Teknik Informatika.

Buat aplikasi:

**"Sistem Manajemen Persediaan dan Keuangan Toko Berbasis Web dengan AI untuk Prioritas Pengecekan Stok dan Rekomendasi Restock."**

## KONDISI TOKO

Ini adalah toko plastik/kebutuhan rumah tangga dengan ratusan variasi produk.

Kondisi nyata:

- Ayah menjaga toko seorang diri.
- Ayah lebih nyaman memakai HP daripada laptop.
- Saat toko ramai, ayah TIDAK mungkin memasukkan setiap transaksi pembeli.
- Toko bukan supermarket dan bukan POS.
- Produk dapat diretur pelanggan.
- Produk memiliki berbagai satuan: pcs, bungkus, pak, bal, lusin, dan sebagainya.
- Satu produk dapat mempunyai beberapa konversi satuan.
- Ibu mengurus pemasukan dan pengeluaran.
- Target sistem adalah membantu ayah mengelola stok dan membantu ibu mengelola uang.
- Sistem harus tetap berguna walaupun transaksi per pembeli tidak dicatat.
- Sistem harus mobile-first, tetapi tetap nyaman digunakan di desktop.

## KEPUTUSAN DESAIN YANG WAJIB DIPATUHI

JANGAN membuat aplikasi sebagai POS/kasir per pembeli.

JANGAN membuat ayah harus:

- memilih produk setiap kali ada pembeli;
- scan barang satu per satu setiap transaksi;
- mengetik transaksi satu per satu;
- menggunakan voice sebagai metode utama.

Sistem menggunakan:

1. pengecekan stok berkala;
2. pencatatan barang masuk;
3. penyesuaian stok;
4. laporan penjualan agregat harian;
5. pencatatan kas awal dan kas akhir;
6. pencatatan uang masuk/keluar;
7. analisis histori;
8. AI/ML untuk rekomendasi.

---

# STACK UTAMA

Backend utama WAJIB:

- Node.js
- TypeScript
- Express
- MySQL
- mysql2/promise
- dotenv

Frontend:

- HTML
- CSS
- TypeScript
- Vite

AI/ML:

- boleh menggunakan Python + FastAPI sebagai service terpisah;
- Python hanya sebagai AI/ML engine;
- TypeScript + Express tetap menjadi backend utama.

Jangan gunakan Prisma untuk MVP.
Jangan gunakan Laravel.
Jangan ubah backend utama ke Python.

---

# TUJUAN UTAMA

Sistem harus menjawab:

### Untuk ayah:

1. Barang apa yang perlu dicek sekarang?
2. Barang mana yang cepat bergerak?
3. Barang mana yang bergerak sedang?
4. Barang mana yang lambat?
5. Barang mana yang hampir tidak bergerak?
6. Barang mana yang stoknya menipis?
7. Barang mana yang sebaiknya diprioritaskan untuk restock?

### Untuk ibu:

1. Berapa uang masuk hari ini?
2. Berapa uang keluar hari ini?
3. Berapa kas akhir?
4. Berapa penjualan tunai?
5. Berapa penjualan non-tunai?
6. Berapa penjualan bersih?
7. Berapa laba kotor per periode jika data persediaan lengkap?

---

# KONSEP STOK

Jangan mencatat transaksi pembeli satu per satu.

Stok dihitung melalui:

**Barang keluar = stok awal + barang masuk - stok akhir +/- penyesuaian**

Contoh:

stok awal 100
barang masuk 20
stok akhir 80

maka:

barang keluar = 100 + 20 - 80 = 40

Angka 40 adalah jumlah keluar selama periode antara dua pengecekan.

---

# SATUAN PRODUK

Setiap produk wajib memiliki satuan dasar.

Contoh:

Styrofoam A:
- satuan dasar = pcs
- 1 bungkus = 20 pcs
- 1 bal = 200 pcs

Database menyimpan stok dalam satuan dasar.

UI boleh menampilkan satuan yang lebih mudah dipahami.

JANGAN pernah menyimpan:

"stok = 20"

tanpa mengetahui 20 apa.

---

# COLD START

Pada hari pertama sistem belum mempunyai histori.

JANGAN berpura-pura AI langsung mengetahui pola.

Gunakan data awal dari pengguna:

- klasifikasi penting: tinggi/sedang/rendah;
- stok minimum;
- lead time supplier;
- perkiraan tingkat pergerakan;
- barang prioritas pilihan ayah.

Selain itu, prioritaskan pengecekan awal untuk:

- stok yang mendekati minimum;
- barang penting;
- barang dengan lead time lama;
- barang yang dipilih pengguna.

Setelah histori terkumpul, barulah gunakan analisis/ML.

---

# PRIORITAS PENGECEKAN STOK

Sistem harus membedakan:

**prioritas cek** dan **prioritas restock**.

Prioritas cek menjawab:

> "Barang mana yang perlu dihitung sekarang?"

Faktor yang dapat digunakan:

- kecepatan pergerakan;
- stok sekarang;
- stok minimum;
- waktu sejak pengecekan terakhir;
- riwayat selisih stok;
- lead time;
- tingkat kepentingan barang.

Buat skor prioritas yang dapat dijelaskan.

Contoh:

prioritas =
movement_score
+ stock_risk
+ overdue_check_score
+ discrepancy_risk
+ lead_time_risk

Bobot jangan hard-code tanpa konfigurasi. Simpan di konfigurasi atau environment jika relevan.

Hasil:

- HIGH
- MEDIUM
- LOW

Sistem harus bisa menjelaskan alasan:

"Prioritas tinggi karena stok rendah, bergerak cepat, dan sudah 4 hari tidak dicek."

---

# BARANG LAMBAT

Jangan hanya fokus pada barang cepat laku.

Sistem harus menyimpan histori semua produk.

Klasifikasi:

- FAST
- MEDIUM
- SLOW
- VERY_SLOW

Barang lambat tetap termasuk dalam persediaan dan tetap dihitung pada laporan persediaan.

Perbedaannya hanya pada frekuensi pengecekan dan prioritas.

Contoh:

Barang A:
100 -> 70 -> 40 -> 10 = cepat

Barang B:
100 -> 95 -> 91 -> 88 = lambat

Barang C:
100 -> 100 -> 99 -> 99 = sangat lambat

---

# AI / ML

AI tidak boleh berupa chatbot tempelan.

AI harus punya fungsi nyata.

Prioritas AI:

1. klasifikasi pergerakan barang;
2. analisis pola;
3. prediksi kebutuhan;
4. rekomendasi prioritas cek;
5. rekomendasi restock.

Gunakan pendekatan bertahap:

### Baseline

- rule-based;
- moving average;
- weighted scoring.

### ML

Setelah data cukup, uji model seperti:

- Random Forest;
- regresi;
- model lain yang memang cocok dengan data.

Jangan memilih model hanya karena terdengar canggih.

Model harus dievaluasi dengan data nyata.

Untuk TA, siapkan:

- feature engineering;
- training;
- validation;
- metrics;
- baseline comparison.

---

# REKOMENDASI RESTOCK

Jangan hanya melihat "barang paling laku".

Gunakan minimal:

- stok saat ini;
- rata-rata keluar;
- prediksi kebutuhan;
- stok minimum;
- lead time;
- barang yang sedang dipesan;
- tingkat kepentingan.

Contoh:

Barang A:
stok 20
rata-rata keluar 25/hari
lead time 3 hari
-> prioritas tinggi

Barang B:
stok 150
rata-rata keluar 2/hari
-> prioritas rendah

Sistem wajib menyimpan alasan rekomendasi.

---

# KEUANGAN HARIAN

Jangan mencatat setiap pembeli.

Di akhir hari ibu melakukan penutupan kas.

Input:

- kas awal;
- kas akhir;
- pengeluaran tunai;
- pemasukan tunai selain penjualan;
- pengembalian uang pelanggan;
- penjualan non-tunai.

Jika diperlukan:

**Penjualan tunai =
kas akhir
- kas awal
- pemasukan tunai selain penjualan
+ pengeluaran tunai
+ pengembalian pelanggan**

Kemudian:

**Total penjualan =
penjualan tunai
+ penjualan non-tunai
- retur penjualan**

Jangan menyebut perubahan kas sebagai laba.

---

# LABA KOTOR

Gunakan pendekatan persediaan periodik.

**HPP = persediaan awal + pembelian bersih - persediaan akhir**

**Laba kotor = penjualan bersih - HPP**

Contoh:

persediaan awal = 10 juta
pembelian bersih = 4 juta
persediaan akhir = 8 juta

HPP = 10 + 4 - 8 = 6 juta

Penjualan bersih = 8 juta

Laba kotor = 8 - 6 = 2 juta

PENTING:

- laba kotor harian tidak perlu dipaksakan;
- laba kotor sebaiknya dihitung mingguan/bulanan;
- jika stok akhir belum lengkap, tampilkan "estimasi" atau "data belum cukup";
- jangan menampilkan angka pasti tanpa data yang cukup.

Barang lambat tetap dihitung dalam persediaan akhir.

---

# HARGA MODAL

Simpan histori harga pembelian.

Contoh:

1 Jan = 5000
20 Jan = 5500
5 Feb = 5200

Untuk MVP gunakan metode biaya yang konsisten, misalnya weighted average.

Jangan menghapus histori harga lama.

---

# BARANG MASUK

Saat supplier datang:

- pilih supplier;
- pilih produk;
- jumlah;
- satuan;
- harga beli;
- tanggal;
- nomor nota jika ada.

Barang masuk wajib mempengaruhi stok.

---

# PENYESUAIAN

Dukungan wajib:

- retur pelanggan;
- barang rusak;
- barang hilang;
- koreksi hasil hitung;
- salah input.

Setiap adjustment wajib memiliki:

- produk;
- jumlah;
- tipe;
- alasan;
- user;
- tanggal.

---

# USER ROLE

Minimal:

AYAH:
- stok;
- barang masuk;
- stock count;
- adjustment;
- lihat rekomendasi.

IBU:
- cash;
- penjualan agregat;
- pengeluaran;
- laporan.

ADMIN:
- produk;
- kategori;
- satuan;
- supplier;
- konfigurasi;
- user;
- AI settings.

---

# API

Gunakan REST API.

Minimal endpoint:

GET/POST/PUT/DELETE:
`/api/products`

GET/POST:
`/api/stock-counts`

GET/POST:
`/api/stock-adjustments`

GET/POST:
`/api/purchases`

GET/POST:
`/api/cash-reports`

GET/POST:
`/api/cash-movements`

GET/POST:
`/api/sales-summaries`

GET:
`/api/reports`

GET:
`/api/ai/check-priority`

GET:
`/api/ai/restock`

POST:
`/api/ai/predict`

Tambahkan endpoint auth dan users bila authentication digunakan.

Gunakan controller -> service -> model/repository.
Jangan menaruh semua logika di route.

---

# DATABASE

Minimal tabel:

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

Buat foreign key.
Gunakan index untuk kolom pencarian utama.
Gunakan transaction database pada operasi yang mengubah banyak tabel sekaligus.

---

# FRONTEND

Mobile-first.

Ayah harus bisa menggunakan aplikasi dengan satu tangan.

Dashboard ayah:

- jumlah barang perlu dicek;
- daftar prioritas;
- stok menipis;
- rekomendasi restock;
- barang cepat/lambat.

Dashboard ibu:

- kas awal;
- kas akhir;
- penjualan;
- pengeluaran;
- laporan.

Desktop:
- tabel lebih lengkap;
- filter;
- pencarian;
- laporan;
- administrasi.

Gunakan UI yang sederhana dan kontras.
Prioritaskan black/white/gray sebagai dasar visual.

---

# STRUKTUR FOLDER

Gunakan:

backend/
frontend/
ai-service/
database/
docs/

Backend:

src/config
src/controllers
src/middlewares
src/models
src/routes
src/services
src/utils
src/types
src/server.ts

Frontend:

src/pages
src/components
src/services
src/utils
src/types

AI:

app
models
training
data

---

# NON-FUNCTIONAL REQUIREMENTS

- TypeScript strict mode.
- Environment variables.
- Validation request.
- Error handling terpusat.
- Authentication dan authorization.
- Logging.
- Backup database.
- API response konsisten.
- Jangan expose secret API key.
- Jangan langsung percaya input frontend.
- Gunakan prepared statements / parameterized query.
- Buat migration dan seed.
- Dokumentasikan cara menjalankan project.

---

# URUTAN IMPLEMENTASI

Kerjakan bertahap:

1. Setup project.
2. MySQL connection.
3. Products/categories/units.
4. Supplier.
5. Purchase.
6. Stock count.
7. Stock adjustment.
8. Stock movement.
9. Cash report.
10. Daily sales summary.
11. Dashboard ayah.
12. Dashboard ibu.
13. Analytics.
14. Priority check baseline.
15. Restock baseline.
16. AI/ML service.
17. Model evaluation.
18. Integrasi AI dengan Express.
19. Reports.
20. Testing.
21. Deployment.

Jangan membuat semuanya sekaligus.

---

# FORMAT JAWABAN SAAT MENGERJAKAN

Saya belajar backend sambil membuat project.

Karena itu:

- jelaskan langkah per fase;
- berikan kode lengkap untuk satu bagian yang sedang dikerjakan;
- jangan melompat ke fitur berikutnya sebelum fondasinya jelas;
- jelaskan request flow secara sederhana;
- jangan memasukkan abstraksi yang tidak diperlukan;
- gunakan komentar kode yang pendek dan sederhana;
- jelaskan fungsi tiap file;
- jelaskan hubungan route -> controller -> service -> database;
- sertakan SQL migration;
- sertakan contoh request/response API.

Saat menemukan masalah desain, jelaskan alasan teknisnya sebelum mengubah arsitektur.

---

# HASIL AKHIR YANG DITARGETKAN

Ayah membuka HP dan melihat:

"8 barang perlu dicek"

Sistem menjelaskan mengapa 8 barang itu dipilih.

Setelah pengecekan:

"Styrofoam A sekarang 20 pcs"

Data masuk ke histori.

Kemudian sistem melihat pergerakan dan memberi:

"Prioritas restock tinggi"

Ibu menutup kas:

kas awal = 300.000
kas akhir = 2.650.000
pengeluaran tunai = 500.000
penjualan non-tunai = 300.000

Sistem menghitung laporan penjualan dan kas.

Pada akhir periode, setelah persediaan awal, pembelian bersih, dan persediaan akhir tersedia:

HPP = persediaan awal + pembelian bersih - persediaan akhir

Laba kotor = penjualan bersih - HPP

Jika data belum cukup:

jangan mengarang.
Tampilkan:
**"Laba kotor belum dapat dihitung secara pasti karena data persediaan belum lengkap."**

---

# BATASAN YANG WAJIB DIJAGA

Jangan mengklaim:

- sistem tahu setiap pembelian pelanggan;
- sistem tahu penjualan tiap produk secara harian jika tidak ada data;
- AI pasti benar;
- laba harian pasti akurat;
- barang lambat tidak perlu dihitung.

Sistem harus transparan terhadap keterbatasan datanya.

---

Sekarang mulai dari **FASE 1: setup project TypeScript + Express + MySQL**, bukan dari AI.

Sebelum menulis fitur lain, buat:

1. struktur folder;
2. package.json;
3. tsconfig;
4. `.env.example`;
5. koneksi MySQL;
6. Express app;
7. health-check endpoint;
8. error handler;
9. contoh response API.

Berikan kode lengkap dan jelaskan alurnya dengan bahasa Indonesia yang sederhana.
