# Masalah Pencatatan Keuangan Toko

> Dokumen ini menjelaskan **kondisi nyata toko** dan **masalah yang ingin diselesaikan**.
> Solusinya ada di `02_SOLUSI_TOKO.md`.

---

## 1. Profil Toko

- Toko plastik / kebutuhan rumah tangga **di pasar tradisional**.
- Barang dagangan **200 jenis lebih**.
- Pembayaran **hampir semuanya tunai**. QRIS ada, tapi jarang dipakai.

## 2. Siapa yang Terlibat

| Orang | Peran | Kondisi |
|---|---|---|
| **Ayah** | Menjaga toko setiap hari | **Tidak paham komputer**. Hafal harga modal dan harga jual, tapi kadang lupa lalu melihat nota. |
| **Ibu** | Mengurus dan mencatat uang toko | Paham komputer. Mencatat di **buku tulis**. **Tidak bisa standby** di toko. |
| **Anak (penulis)** | Membantu pencatatan / sistem | Bekerja, hanya bisa membantu saat **libur (misalnya Minggu)**. |

Hanya ayah yang ada di toko setiap hari.

---

## 3. Cara Toko Berjalan Sekarang

### 3.1 Cara melayani pembeli

1. Pembeli menyebutkan barang yang diinginkan.
2. **Ayah yang mengambil** barangnya, karena pembeli tidak mengambil sendiri.
3. Ayah **menghitung total di kepala**.
4. Ayah menerima uang dan memberi kembalian.

Ini berbeda dengan minimarket (seperti Alfamart). Di minimarket pembeli mengambil barang sendiri lalu kasir tinggal men-scan.

### 3.2 Alur uang harian

```
PAGI    Ayah membawa "uang kemarin" (sebagian) + uang receh untuk kembalian
          |
SIANG   Semua uang pembeli masuk ke SATU laci
        Ayah kadang mengambil uang laci untuk:
          - belanja stok barang (kulakan)  -> ada nota
          - keperluan pribadi (makan, rokok) -> biasanya tanpa nota
          - mengembalikan uang retur pembeli
          |
MALAM   Ayah menyerahkan uang laci ke ibu
        (uang receh 500/1000 tetap ditinggal di laci)
        Ibu menghitung dan menulis totalnya di buku
          |
        Kadang uang yang sudah dihitung terpakai lagi
        (misalnya untuk beli rokok di malam hari)
          |
BESOK   Sebagian uang dibawa lagi untuk kembalian
        (pecahan besar seperti 100 ribuan tidak dibawa)
```

### 3.3 Catatan yang sudah ada

- Buku tulis ibu sudah berisi catatan **berbulan-bulan**.
- Isinya hanya **jumlah uang yang dibawa pulang ayah setiap hari**.
- Belum ada catatan pengeluaran, modal, atau penjualan yang terpisah.
- Nota kulakan **ada**. Sebagian dicetak, sebagian **tulisan tangan**.

---

## 4. Masalah Utama

### Masalah 1: Sistem kasir (POS) tidak bisa dipakai

- Pasar ramai dan temponya cepat.
- Ayah melayani sendirian: mengambil barang, menghitung, dan memberi kembalian.
- Ayah **tidak sempat** mengetik transaksi satu per satu.
- Ayah **tidak paham komputer**.

### Masalah 2: Uang di laci tercampur

Satu laci berisi uang dengan arti yang berbeda-beda:

- hasil penjualan;
- uang kembalian dari kemarin;
- uang yang keluar lagi untuk kulakan;
- uang yang keluar untuk keperluan pribadi;
- uang yang dikembalikan karena retur.

Akibatnya, malam hari ibu hanya tahu **"ada uang sekian"**.

### Masalah 3: Tidak tahu untung yang sebenarnya

Pada sistem kasir, keuntungan jelas per barang:

```
Harga jual 7.000 - Modal 5.000 = Untung 2.000
```

Uang 5.000 itu hanya **balik modal**, bukan untung.

Di toko ini barang yang terjual tidak dicatat, sehingga:

- **penjualan** sebenarnya per hari tidak diketahui;
- **modal barang yang terjual** tidak diketahui;
- **untung** tidak diketahui;
- **pengeluaran pribadi** (makan, rokok) tercampur dengan pengeluaran toko.

### Masalah 4: Pembeli boleh retur

Aturan di pasar membolehkan retur. Uang bisa keluar lagi dari laci tanpa tercatat.

### Masalah 5: Tidak ada yang bisa mencatat setiap hari

- Ayah ada di toko setiap hari, tapi tidak bisa memakai komputer.
- Ibu dan anak bisa memakai komputer, tapi **tidak setiap hari**.

---

## 5. Yang Dibutuhkan

| Prioritas | Kebutuhan |
|---|---|
| **Wajib** | Mengetahui **pemasukan (penjualan)**, **pengeluaran**, dan **modal** yang terpisah |
| **Wajib** | Mengetahui **perkiraan untung (laba)** |
| Opsional | Melihat stok barang di sistem (stok masih bisa dicek langsung ke rak) |

## 6. Syarat dari Kampus (Skripsi)

- Harus ada **metode komputasi**: machine learning, data mining, text mining, deep learning, dan sejenisnya.
- Harus ada **AI**.
- Sebaiknya **bukan chatbot** yang hanya memanggil API luar.
- Aplikasinya ingin **benar-benar dipakai** di toko sendiri.

## 7. Batasan yang Harus Diterima

- Sistem **tidak akan tahu** barang apa saja yang dibeli setiap pembeli.
- Untung hanya bisa **diperkirakan (estimasi)**, tidak bisa dipastikan per transaksi.
- Ketepatan hasil bergantung pada **kedisiplinan menyimpan nota** dan **kelengkapan catatan**.
