# Solusi Pencatatan Uang Toko

> Dokumen ini menjelaskan **rancangan solusi** untuk masalah di `01_MASALAH_TOKO.md`.
> Penjelasan metode laba kotor ada di `03_PEGANGAN_METODE_LABA_KOTOR.txt`.
> Prompt untuk membangun aplikasinya ada di `05_PROMPT_ANTIGRAVITY.md`.
> Versi lama (02 lama dan 04 pencatatan suara) disimpan di folder `arsip/`.

---

## 1. Ide Utama

> **Semua uang toko dibagi ke beberapa "kantong". Setiap kejadian dicatat sebagai uang yang pindah kantong.**
> **Ayah tidak perlu memegang komputer. Malam hari ayah cukup bercerita, ibu yang mencatat (dibantu AI).**

Prinsip:

1. **Bukan sistem kasir.** Tidak ada pencatatan per pembeli.
2. **Ayah bekerja seperti biasa.** Tugas tambahannya hanya tidak membuang nota dan bercerita di malam hari.
3. **Sistem yang berhitung.** Ibu cukup memasukkan angka.
4. **Angka pasti dan angka perkiraan dipisah dengan jelas.**

---

## 2. Kantong Uang

| Kantong | Isinya |
|---|---|
| 💵 **Laci** | Uang tunai di toko, termasuk receh yang ditinggal |
| 🏠 **Kas Ibu** | Uang toko yang sudah dibawa pulang dan dipegang ibu |
| 📱 **QRIS** | Uang dari pembayaran QRIS |
| 📦 **Barang (stok)** | Uang yang sudah berubah jadi barang dagangan |
| 🧾 **Utang ke supplier** | Kulakan yang belum dibayar (per toko supplier) |
| 📝 **Kasbon pembeli** *(jika ada)* | Pembeli yang membawa barang tapi belum bayar |

Ada juga dua "tujuan akhir" uang yang **keluar dari toko**:

| Keluar ke | Contoh |
|---|---|
| **Biaya toko (operasional)** | Retribusi pasar, sewa los, isolasi, kantong untuk pembeli |
| **Prive (pribadi)** | Makan, rokok, kebutuhan rumah |

---

## 3. Daftar Kejadian

Setiap kejadian = uang pindah dari satu kantong ke kantong lain.

| Kejadian | Dari | Ke | Contoh |
|---|---|---|---|
| **Bawa uang pagi** | Kas Ibu | Laci | Ayah bawa 200rb untuk kembalian |
| **Setoran malam** | Laci | Kas Ibu | Ayah serahkan 1.380rb ke ibu |
| **Kulakan tunai** | Laci / Kas Ibu | Barang | Beli kresek 300rb, bayar tunai |
| **Kulakan utang** | Utang supplier | Barang | Ambil barang 500rb di Toko Jaya, bayar minggu depan |
| **Bayar utang** | Laci / Kas Ibu | Utang supplier | Bayar Toko Jaya 200rb |
| **Biaya toko** | Laci / Kas Ibu | Biaya toko | Retribusi 5rb |
| **Prive** | Laci / Kas Ibu | Prive | Makan 15rb, rokok 25rb |
| **Retur ke pembeli** | Laci | (mengurangi penjualan) | Kembalikan uang 20rb |
| **Kasbon pembeli** *(opsional)* | Barang | Kasbon | Bu Sri ngebon 30rb |
| **Pelunasan kasbon** *(opsional)* | Kasbon | Laci | Bu Sri bayar 30rb |
| **Penjualan** | *(dihitung otomatis, lihat bagian 4)* | Laci / QRIS | |

Catatan:
- Uang yang dipakai ibu di malam hari (misalnya beli rokok dari uang yang sudah dihitung) dicatat sebagai **Prive dari Kas Ibu**.
- Kulakan utang **tidak mengurangi uang** hari itu. Uangnya baru keluar saat utang dibayar.

---

## 4. Cara Menghitung Penjualan (Pasti)

Penjualan **tidak dicatat per pembeli**, tapi dihitung dari isi laci. Seperti menghitung isi dompet: kalau tahu isi awal, isi akhir, dan berapa yang diambil, maka uang yang masuk **pasti** ketahuan.

```
Laci awal  = receh yang ditinggal kemarin + uang dibawa pagi
Laci akhir = setoran malam + receh yang ditinggal malam ini

Uang masuk laci = Laci akhir - Laci awal + semua uang yang keluar dari laci hari itu

Penjualan tunai = Uang masuk laci - pelunasan kasbon yang masuk laci
Penjualan total = Penjualan tunai + QRIS + kasbon baru
```

Contoh:

```
Receh ditinggal kemarin     50.000
Pagi dibawa                200.000   -> Laci awal  = 250.000
Siang kulakan dari laci    300.000
Siang makan dari laci       20.000
Malam setoran            1.380.000
Receh ditinggal malam ini   50.000   -> Laci akhir = 1.430.000

Penjualan tunai = 1.430.000 - 250.000 + 300.000 + 20.000 = 1.500.000
```

**Kenapa uang keluar ditambahkan?** Karena uang itu juga berasal dari pembeli, cuma sudah keluar lagi sebelum sampai ke ibu.

**Retur** tidak perlu ditambahkan. Uang retur memang mengurangi isi laci, jadi hasilnya sudah penjualan bersih. Kalau retur dicatat, itu hanya sebagai informasi.

**Syarat agar angka ini pasti:** semua uang yang keluar dari laci harus tercatat. Kalau ayah lupa menyebut 20rb, penjualan akan terhitung kurang 20rb.

**Receh di laci:** dianggap sama dengan hari sebelumnya, kecuali ibu mengisi angka baru (misalnya saat dihitung ulang sebulan sekali).

---

## 5. Yang Pasti dan yang Perkiraan

| Yang ingin diketahui ibu | Pasti / Perkiraan | Sumber |
|---|---|---|
| **Uang masuk** (penjualan) per hari | ✅ Pasti* | Hitungan laci (bagian 4) + QRIS |
| **Uang keluar**, dipisah: kulakan / bayar utang / biaya toko / prive / retur | ✅ Pasti* | Nota + cerita ayah |
| **Uang yang jadi barang** (total belanja stok) | ✅ Pasti | Nota kulakan (tunai + utang) |
| **Utang ke supplier**: total, sisa, jatuh tempo, riwayat bayar | ✅ Pasti | Nota utang + catatan bayar |
| **Kasbon pembeli** | ✅ Pasti | Catatan kasbon |
| **Saldo tiap kantong** (Laci, Kas Ibu, QRIS) | ✅ Pasti* | Jumlah semua mutasi |
| **Untung (laba)** | ⚠️ Perkiraan | Metode laba kotor (`03_...txt`) |
| **Nilai barang yang masih ada di rak** | ⚠️ Perkiraan | Stok awal + kulakan - modal barang terjual (perkiraan). Jadi pasti kalau dilakukan **stok opname** |

\* Pasti **selama semua kejadian tercatat**. Yang membuatnya meleset adalah catatan yang terlupa, bukan rumusnya.

### Perkiraan untung (ringkas)

```
Margin rata-rata = rata-rata (harga jual - harga modal) / harga jual,
                   ditimbang dengan nilai kulakan tiap barang
Modal barang terjual (HPP) = Penjualan x (1 - margin rata-rata)
Laba kotor  = Penjualan - HPP
Laba bersih = Laba kotor - Biaya toko
Prive       = ditampilkan terpisah
```

Penjelasan lengkap dan contoh ada di `03_PEGANGAN_METODE_LABA_KOTOR.txt`.

### Perkiraan nilai barang di rak

```
Nilai barang = nilai stok opname terakhir + kulakan sejak itu - HPP perkiraan sejak itu
```

Setiap kali stok opname dilakukan (misalnya sebulan sekali saat libur), angkanya **dikoreksi** ke nilai yang sebenarnya. Selisihnya bisa dipakai untuk menilai ketepatan perkiraan.

---

## 6. Peran Masing-Masing

| Orang | Yang dilakukan | Beban tambahan |
|---|---|---|
| **Ayah** | Kerja seperti biasa. **Nota tidak dibuang** (masukkan ke kotak/amplop "NOTA"). Malam hari bercerita ke ibu: tadi keluar uang untuk apa saja. | Hampir nol |
| **Ibu** | Malam hari (± 5-10 menit): tanya ayah, rekam/ketik ceritanya, isi uang pagi dan setoran, foto/ketik nota, cek hasilnya. | Kecil |
| **Anak** | Hari Minggu: cek catatan seminggu, impor QRIS, perbarui daftar harga barang, sesekali stok opname. | Kecil |

**Cadangan kalau ayah sering lupa saat bercerita:** sediakan kertas kecil "UANG KELUAR" di dekat laci. Ayah cukup menulis angkanya dan mencentang jenisnya (kulakan / makan / rokok / retur / lain), lalu memasukkannya ke kotak nota.

**Opsional:** kalau ayah bisa, ayah boleh langsung mengirim voice note WhatsApp saat kejadian. Ini tidak wajib.

---

## 7. Alur Harian

```
SIANG   Ayah jualan seperti biasa.
        Nota kulakan dan kertas "uang keluar" masuk kotak.

MALAM   Ibu : "Tadi keluar apa saja, Pak?"
        Ayah: "Kulakan kresek 300 nang Pak Budi, mangan 20,
               utang toko Jaya 500 bayar minggu ngarep."
          |
          v
        Ibu membuka aplikasi -> menu "Tutup Hari":
          1. Isi uang dibawa pagi dan setoran malam
          2. Rekam / ketik cerita ayah apa adanya
          3. AI memecahnya menjadi daftar kejadian
          4. Ibu mengecek: OK / ubah / hapus
          5. Simpan
          |
          v
        Sistem menghitung penjualan, saldo kantong, utang, dan laporan.
```

Kalau AI belum siap (tahap awal), ibu mengisi kejadian lewat **form biasa** yang sederhana.

---

## 8. Fitur Aplikasi

### Wajib (untuk ibu)

1. **Tutup Hari**: uang pagi, setoran malam, receh ditinggal, daftar kejadian hari itu. Hari yang belum ditutup diberi tanda.
2. **Catat Kejadian**: form sederhana per jenis kejadian (bagian 3), bisa lampirkan foto nota.
3. **Utang Supplier**: daftar supplier, utang per supplier, sisa, jatuh tempo, riwayat bayar, pengingat utang yang hampir jatuh tempo.
4. **Kasbon Pembeli** *(opsional)*: daftar pembeli yang ngebon dan pelunasannya.
5. **Daftar Barang**: nama, kategori, satuan, harga modal, harga jual, riwayat perubahan harga.
6. **Laporan** (harian / mingguan / bulanan):
   - uang masuk (penjualan tunai, QRIS);
   - uang keluar dipisah per jenis;
   - uang yang jadi barang;
   - utang dan kasbon;
   - saldo tiap kantong;
   - perkiraan laba kotor dan laba bersih (diberi label **"perkiraan"**);
   - prive.
7. **Stok Opname**: isi nilai stok hasil hitung langsung, untuk koreksi perkiraan nilai barang.
8. **Data Lama**: memasukkan catatan buku ibu (hanya setoran malam). Ditandai **"data lama, tanpa rincian pengeluaran"**.
9. **Impor QRIS**: unggah riwayat transaksi dari aplikasi merchant (CSV).

### Opsional (untuk membantu ayah melayani pembeli)

| Fitur | Penjelasan | Rekomendasi |
|---|---|---|
| **Daftar harga cetak** | Sistem mencetak daftar harga per kategori dengan huruf besar untuk ditempel di toko. Harga ikut terbarui dari daftar barang. | ✅ Paling realistis, mulai dari sini |
| **Kalkulator sederhana** | Layar HP dengan tombol barang yang sering dibeli dan huruf besar. Tekan barang, total muncul. | Coba dulu, belum tentu sempat dipakai saat ramai |
| **Kalkulator suara** | Ayah bilang "ember besar loro, gayung telu", HP menyebutkan totalnya. | Pengembangan lanjutan |

---

## 9. Metode Komputasi dan AI (untuk Skripsi)

**Pencatatan uangnya sendiri tidak membutuhkan AI**, karena hanya hitungan tambah-kurang. AI dipakai untuk menyelesaikan **Masalah 5: tidak ada yang bisa mencatat setiap hari**, yaitu mengubah cerita ayah yang bebas menjadi catatan keuangan yang rapi.

### Komponen utama: dari cerita ayah ke catatan keuangan

| Tahap | Tugas | Metode | Cara mengukur |
|---|---|---|---|
| 1 | Suara -> teks | **Whisper** (open-source, dijalankan sendiri, bukan API chatbot) | WER (persentase kata salah) |
| 2 | Normalisasi angka lisan | Aturan (rule-based): "satus seket" -> 150.000, "1,3 juta", "300" -> 300.000 | Akurasi |
| 3 | Memecah cerita per kejadian | Segmentasi kalimat | Akurasi |
| 4 | Menentukan jenis kejadian | **Baseline:** TF-IDF + Naive Bayes / SVM vs **Deep learning:** IndoBERT | Akurasi, F1-score |
| 5 | Mengambil jumlah, supplier/pembeli, jatuh tempo | **Baseline:** CRF vs **Deep learning:** IndoBERT (NER) | F1-score per entitas |

Cabang ilmu: **text mining / NLP + deep learning**.

Inti penelitian: **membandingkan metode baseline dengan deep learning** pada bahasa pedagang pasar (campuran Jawa-Indonesia, angka lisan, singkatan).

Hasil AI **selalu dicek ibu** sebelum disimpan. Koreksi ibu disimpan sebagai **data latih tambahan**.

### Komponen tambahan (opsional, kalau waktu cukup)

| Komponen | Metode | Kegunaan |
|---|---|---|
| Deteksi hari janggal | Isolation Forest | Memberi tanda "hari ini penjualannya aneh, mungkin ada uang keluar yang lupa dicatat" |
| Prediksi penjualan | Moving average vs Random Forest / XGBoost | Perkiraan penjualan minggu depan. Butuh data beberapa bulan |

### Data

| Data | Asal |
|---|---|
| Rekaman / teks cerita harian | Catatan ibu setiap malam |
| Kalimat sintetis | Dibuat sendiri meniru gaya bicara ayah (beberapa ratus) |
| Label (jenis + entitas) | Diberi manual oleh penulis |

**Data uji sebaiknya dari cerita asli**, bukan sintetis, supaya hasil evaluasinya jujur.

### Calon judul (kasar)

> *"Ekstraksi Informasi Transaksi Keuangan dari Catatan Suara Berbahasa Campuran Jawa-Indonesia Menggunakan IndoBERT pada Sistem Pencatatan Keuangan Toko Tradisional"*

---

## 10. Teknologi

```
Ibu / Anak (HP atau laptop, browser)
        |
        v
Aplikasi Web - Node.js + Express + TypeScript, pola MVC  <->  MySQL
        |
        v  (tahap 2)
Layanan AI - Python (Whisper + model klasifikasi/NER)
```

- Aplikasi yang dipakai ibu: **Node.js + TypeScript** dengan pola **MVC klasik**. Halaman HTML dibuat langsung oleh server (template **EJS**). Tidak ada aplikasi frontend terpisah.
- Database: **MySQL**.
- Python hanya untuk layanan AI.

### Pembagian MVC

| Bagian | Tugas | Contoh |
|---|---|---|
| **Model** | Tabel database dan aturan/rumus data | `Kejadian`, `TutupHari`, `Supplier`, `Barang`; rumus penjualan dan perkiraan laba |
| **View** | Halaman yang dilihat ibu (template EJS) | Halaman Tutup Hari, form kejadian, laporan |
| **Controller** | Menerima permintaan, memanggil Model, memilih View | `TutupHariController` menyimpan setoran lalu menampilkan hasil hitungan |

```
src/
  models/        -> tabel database + rumus (penjualan, laba)
  views/         -> template EJS (halaman)
  controllers/   -> logika tiap halaman
  routes/        -> alamat URL -> controller
  public/        -> CSS, gambar, file JS kecil
```
- Tampilan **mudah dipakai di HP**: tombol besar, bahasa Indonesia sederhana, angka dalam format Rupiah.

---

## 11. Tahapan Pengerjaan

| Tahap | Isi | Hasil |
|---|---|---|
| **0. Uji kebiasaan** (1-2 minggu, tanpa aplikasi) | Ayah menyimpan nota. Malam hari ibu bertanya dan **merekam** cerita ayah. Ibu tetap mencatat di buku. | Ketahuan apakah kebiasaan ini sanggup dijalankan. Rekaman jadi **data awal skripsi**. |
| **1. Aplikasi inti** (tanpa AI) | Fitur wajib di bagian 8, diisi lewat form. | Ibu sudah bisa berhenti mencatat di buku. |
| **2. AI** | Layanan AI (bagian 9) dan kotak "rekam/ketik cerita" di menu Tutup Hari. | Input lebih cepat. Bahan utama skripsi. |
| **3. Bantuan ayah** | Daftar harga cetak, lalu kalkulator kalau ayah mau. | Ayah lebih jarang lupa harga. |

---

## 12. Batasan

- Barang apa saja yang dibeli tiap pembeli **tidak diketahui**.
- **Untung** dan **nilai barang di rak** adalah perkiraan. Nilai barang bisa dikoreksi dengan stok opname.
- Uang masuk dan keluar **pasti selama semua kejadian tercatat**. Kejadian yang lupa diceritakan ayah tidak akan tercatat.
- Data lama di buku ibu hanya berisi setoran, sehingga penjualan pada masa itu tidak bisa dihitung pasti.
- Akurasi speech-to-text bisa turun karena suara bising atau logat kental. Karena itu ada langkah pengecekan oleh ibu.
