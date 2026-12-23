import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { RowDataPacket } from 'mysql2';
import db from '../config/database.js';
import PenggunaModel from '../models/penggunaModel.js';
import PengaturanModel from '../models/pengaturanModel.js';
import SupplierModel from '../models/supplierModel.js';
import PembeliModel from '../models/pembeliModel.js';
import BarangModel from '../models/barangModel.js';
import TutupHariModel from '../models/tutupHariModel.js';
import KejadianModel from '../models/kejadianModel.js';
import StokOpnameModel from '../models/stokOpnameModel.js';
import { addDaysWib, getTodayWib } from '../utils/dateWib.js';

dotenv.config();

async function seed(): Promise<void> {
  console.log('Memulai seed data contoh 2 minggu (Toko Plastik)...');

  // 1. Akun Ibu & Anak
  const hashIbu = await bcrypt.hash('ibu123', 10);
  const hashAnak = await bcrypt.hash('anak123', 10);
  const ibuId = await PenggunaModel.upsert({
    username: 'ibu',
    nama_lengkap: 'Ibu',
    password_hash: hashIbu,
    peran: 'IBU',
  });
  const anakId = await PenggunaModel.upsert({
    username: 'anak',
    nama_lengkap: 'Anak (Admin)',
    password_hash: hashAnak,
    peran: 'ANAK',
  });

  // 2. Pengaturan Toko
  await PengaturanModel.update({
    nama_toko: 'Toko Plastik Berkah',
    fitur_kasbon_aktif: true,
    periode_bobot_bulan: 3,
    margin_manual_persen: null,
    receh_awal_laci: 50_000,
    saldo_awal_kas_ibu: 2_500_000,
    saldo_awal_qris: 150_000,
  });

  // Cek apakah data transaksi contoh sudah ada agar tidak dobel saat dijalankan ulang
  const [cekTutup] = await db.query<RowDataPacket[]>('SELECT COUNT(*) AS cnt FROM tutup_hari');
  if (Number(cekTutup[0]?.cnt || 0) > 0 && !process.argv.includes('--force')) {
    console.log('Data contoh sudah terisi sebelumnya. Gunakan "npm run db:seed -- --force" jika ingin menimpa ulang.');
    return;
  }

  if (process.argv.includes('--force')) {
    console.log('Membersihkan data transaksi lama (--force)...');
    await db.query('SET FOREIGN_KEY_CHECKS = 0');
    await db.query('TRUNCATE TABLE kulakan_detail');
    await db.query('TRUNCATE TABLE kejadian');
    await db.query('TRUNCATE TABLE tutup_hari');
    await db.query('TRUNCATE TABLE stok_opname');
    await db.query('TRUNCATE TABLE riwayat_harga_barang');
    await db.query('TRUNCATE TABLE barang');
    await db.query('TRUNCATE TABLE supplier');
    await db.query('TRUNCATE TABLE pembeli');
    await db.query('SET FOREIGN_KEY_CHECKS = 1');
  }

  // 3. Supplier
  const supJaya = await SupplierModel.create({
    nama: 'Toko Jaya Plastik',
    kontak: '0812-3456-7890',
    alamat: 'Pasar Induk Blok A',
    utang_awal: 300_000,
    catatan: 'Grosir kresek & plastik PE/PP',
  });
  const supSumber = await SupplierModel.create({
    nama: 'Agen Sumber Makmur',
    kontak: '0813-9876-5432',
    alamat: 'Jl. Raya Pasar No. 12',
    utang_awal: 0,
    catatan: 'Gelas plastik, sedotan, mika',
  });
  const supSinar = await SupplierModel.create({
    nama: 'CV Sinar Kemasan',
    kontak: '0856-1122-3344',
    alamat: 'Gudang Selatan',
    utang_awal: 0,
    catatan: 'Kertas nasi, sterofoam, dus kue',
  });
  const supBudi = await SupplierModel.create({
    nama: 'Pak Budi Perabot',
    kontak: '0819-4455-6677',
    alamat: 'Pasar Baru Los C',
    utang_awal: 0,
    catatan: 'Ember, gayung, baskom, sapu',
  });

  // 4. Pembeli Kasbon
  const pemSri = await PembeliModel.create({
    nama: 'Bu Sri (Warung Bakso)',
    kontak: '0812-2233-4455',
    kasbon_awal: 50_000,
  });
  const pemAhmad = await PembeliModel.create({
    nama: 'Pak Ahmad (Es Teh)',
    kontak: '0857-6677-8899',
    kasbon_awal: 0,
  });
  const pemTini = await PembeliModel.create({
    nama: 'Warung Bu Tini',
    kontak: '0813-5544-3322',
    kasbon_awal: 0,
  });

  // 5. Daftar Barang (16 barang khas toko plastik pasar)
  const daftarBarang = [
    { nama: 'Kantong Kresek Hitam 24', kategori: 'Plastik & Kresek', satuan: 'pak', harga_modal: 8_000, harga_jual: 10_000 },
    { nama: 'Kantong Kresek Hitam 28', kategori: 'Plastik & Kresek', satuan: 'pak', harga_modal: 11_000, harga_jual: 14_000 },
    { nama: 'Kantong Kresek Putih 15', kategori: 'Plastik & Kresek', satuan: 'pak', harga_modal: 6_500, harga_jual: 8_500 },
    { nama: 'Plastik PE 1 Kg', kategori: 'Plastik & Kresek', satuan: 'pak', harga_modal: 10_000, harga_jual: 13_000 },
    { nama: 'Plastik PP Bening 1/2 Kg', kategori: 'Plastik & Kresek', satuan: 'pak', harga_modal: 9_000, harga_jual: 12_000 },
    { nama: 'Gelas Plastik 14 oz (isi 50)', kategori: 'Gelas & Sedotan', satuan: 'slop', harga_modal: 5_000, harga_jual: 7_000 },
    { nama: 'Gelas Plastik 16 oz (isi 50)', kategori: 'Gelas & Sedotan', satuan: 'slop', harga_modal: 6_500, harga_jual: 9_000 },
    { nama: 'Sedotan Steril Hitam', kategori: 'Gelas & Sedotan', satuan: 'pak', harga_modal: 4_500, harga_jual: 6_500 },
    { nama: 'Tutup Gelas Datar (isi 50)', kategori: 'Gelas & Sedotan', satuan: 'slop', harga_modal: 3_500, harga_jual: 5_000 },
    { nama: 'Kertas Nasi Coklat (isi 250)', kategori: 'Kemasan Makanan', satuan: 'pak', harga_modal: 22_000, harga_jual: 28_000 },
    { nama: 'Sterofoam Bubur (isi 100)', kategori: 'Kemasan Makanan', satuan: 'bal', harga_modal: 27_000, harga_jual: 35_000 },
    { nama: 'Mika Kue Ukuran 4A (isi 100)', kategori: 'Kemasan Makanan', satuan: 'pak', harga_modal: 14_000, harga_jual: 19_000 },
    { nama: 'Karet Gelang Pentil 1/2 Kg', kategori: 'Kemasan Makanan', satuan: 'pak', harga_modal: 18_000, harga_jual: 24_000 },
    { nama: 'Ember Cor Besar', kategori: 'Perabotan Rumah', satuan: 'pcs', harga_modal: 20_000, harga_jual: 30_000 },
    { nama: 'Gayung Mandi Tebal', kategori: 'Perabotan Rumah', satuan: 'pcs', harga_modal: 7_500, harga_jual: 12_000 },
    { nama: 'Baskom Plastik Sedang', kategori: 'Perabotan Rumah', satuan: 'pcs', harga_modal: 11_000, harga_jual: 16_000 },
  ];

  const barangIds: number[] = [];
  for (const b of daftarBarang) {
    barangIds.push(await BarangModel.create(b));
  }

  // Simulasikan 1 perubahan harga supaya riwayat harga terlihat
  await BarangModel.update(
    barangIds[0],
    { ...daftarBarang[0], harga_modal: 8_200, harga_jual: 10_500 },
    anakId
  );

  const today = getTodayWib();

  // 6. Data Lama (3 baris dari buku ibu 3 minggu lalu)
  await TutupHariModel.saveDataLamaBatch(
    [
      { tanggal: addDaysWib(today, -21), setoran_malam: 1_240_000, catatan: 'Dari buku tulis ibu hal. 12' },
      { tanggal: addDaysWib(today, -20), setoran_malam: 1_410_000, catatan: 'Dari buku tulis ibu hal. 12' },
      { tanggal: addDaysWib(today, -19), setoran_malam: 1_180_000, catatan: 'Dari buku tulis ibu hal. 13' },
    ],
    ibuId
  );

  // 7. Stok Opname awal (14 hari lalu)
  await StokOpnameModel.upsert({
    tanggal: addDaysWib(today, -14),
    nilai_aktual: 22_000_000,
    nilai_perkiraan_saat_itu: null,
    selisih: null,
    catatan: 'Stok opname awal saat mulai memakai aplikasi',
    dibuat_oleh: anakId,
  });

  // 8. Data Harian 14 Hari (H-13 s.d. H-1 sudah ditutup lengkap, H-0 hari ini masih terbuka)
  const polaHarian = [
    { pagi: 200_000, setoran: 1_380_000, kulakanLaci: 300_000, makan: 20_000, rokokKasIbu: 0, biaya: 5_000, qris: 50_000, retur: 0 },
    { pagi: 200_000, setoran: 1_520_000, kulakanLaci: 0, makan: 25_000, rokokKasIbu: 28_000, biaya: 5_000, qris: 85_000, retur: 15_000 },
    { pagi: 200_000, setoran: 1_190_000, kulakanLaci: 420_000, makan: 20_000, rokokKasIbu: 0, biaya: 5_000, qris: 35_000, retur: 0 },
    { pagi: 250_000, setoran: 1_650_000, kulakanLaci: 250_000, makan: 20_000, rokokKasIbu: 28_000, biaya: 15_000, qris: 110_000, retur: 0 },
    { pagi: 200_000, setoran: 1_280_000, kulakanLaci: 350_000, makan: 18_000, rokokKasIbu: 0, biaya: 5_000, qris: 60_000, retur: 20_000 },
    { pagi: 200_000, setoran: 1_820_000, kulakanLaci: 400_000, makan: 25_000, rokokKasIbu: 30_000, biaya: 5_000, qris: 140_000, retur: 0 },
    { pagi: 250_000, setoran: 2_050_000, kulakanLaci: 300_000, makan: 30_000, rokokKasIbu: 0, biaya: 25_000, qris: 175_000, retur: 10_000 },
    { pagi: 200_000, setoran: 1_310_000, kulakanLaci: 280_000, makan: 20_000, rokokKasIbu: 28_000, biaya: 5_000, qris: 45_000, retur: 0 },
    { pagi: 200_000, setoran: 1_470_000, kulakanLaci: 320_000, makan: 20_000, rokokKasIbu: 0, biaya: 5_000, qris: 95_000, retur: 0 },
    { pagi: 200_000, setoran: 1_240_000, kulakanLaci: 500_000, makan: 22_000, rokokKasIbu: 28_000, biaya: 10_000, qris: 70_000, retur: 25_000 },
    { pagi: 200_000, setoran: 1_590_000, kulakanLaci: 210_000, makan: 20_000, rokokKasIbu: 0, biaya: 5_000, qris: 120_000, retur: 0 },
    { pagi: 250_000, setoran: 1_760_000, kulakanLaci: 380_000, makan: 25_000, rokokKasIbu: 30_000, biaya: 5_000, qris: 130_000, retur: 0 },
    { pagi: 200_000, setoran: 1_910_000, kulakanLaci: 260_000, makan: 25_000, rokokKasIbu: 0, biaya: 5_000, qris: 160_000, retur: 0 },
  ];

  for (let i = 0; i < polaHarian.length; i++) {
    const hariKe = 13 - i; // 13 hari lalu s.d. kemarin
    const tgl = addDaysWib(today, -hariKe);
    const p = polaHarian[i];

    await TutupHariModel.saveAndSync({
      tanggal: tgl,
      uang_dibawa_pagi: p.pagi,
      setoran_malam: p.setoran,
      receh_ditinggal: 50_000,
      status: 'DITUTUP',
      catatan: i === 6 ? 'Hari Minggu pasar ramai' : null,
      dibuat_oleh: ibuId,
    });

    if (p.kulakanLaci > 0) {
      // Sertakan rincian barang agar metode laba kotor tertimbang langsung aktif!
      const b1 = barangIds[i % 5]; // kresek/plastik (paling sering kulakan)
      const b2 = barangIds[5 + (i % 4)]; // gelas/sedotan
      const qty1 = Math.max(10, Math.floor((p.kulakanLaci * 0.65) / daftarBarang[i % 5].harga_modal));
      const qty2 = Math.max(5, Math.floor((p.kulakanLaci * 0.35) / daftarBarang[5 + (i % 4)].harga_modal));

      await KejadianModel.create({
        tanggal: tgl,
        jenis: 'KULAKAN_TUNAI',
        jumlah: p.kulakanLaci,
        dari_kantong: 'LACI',
        ke_kantong: 'BARANG',
        supplier_id: i % 2 === 0 ? supJaya : supSumber,
        kategori: 'Plastik & Kresek',
        catatan: 'Belanja stok siang hari',
        dibuat_oleh: ibuId,
        rincian_barang: [
          { barang_id: b1, jumlah: qty1, harga_satuan: daftarBarang[i % 5].harga_modal },
          { barang_id: b2, jumlah: qty2, harga_satuan: daftarBarang[5 + (i % 4)].harga_modal },
        ],
      });
    }

    if (p.makan > 0) {
      await KejadianModel.create({
        tanggal: tgl,
        jenis: 'PRIVE',
        jumlah: p.makan,
        dari_kantong: 'LACI',
        ke_kantong: 'PRIVE',
        kategori: 'Makan',
        catatan: 'Makan siang ayah di pasar',
        dibuat_oleh: ibuId,
      });
    }

    if (p.rokokKasIbu > 0) {
      await KejadianModel.create({
        tanggal: tgl,
        jenis: 'PRIVE',
        jumlah: p.rokokKasIbu,
        dari_kantong: 'KAS_IBU',
        ke_kantong: 'PRIVE',
        kategori: 'Rokok',
        catatan: 'Beli rokok malam hari dari uang setoran',
        dibuat_oleh: ibuId,
      });
    }

    if (p.biaya > 0) {
      await KejadianModel.create({
        tanggal: tgl,
        jenis: 'BIAYA_TOKO',
        jumlah: p.biaya,
        dari_kantong: 'LACI',
        ke_kantong: 'BIAYA_TOKO',
        kategori: p.biaya > 10_000 ? 'Plastik / Isolasi' : 'Retribusi Pasar',
        catatan: p.biaya > 10_000 ? 'Beli lakban & sapu toko' : 'Retribusi harian pasar',
        dibuat_oleh: ibuId,
      });
    }

    if (p.qris > 0) {
      await KejadianModel.create({
        tanggal: tgl,
        jenis: 'QRIS_MASUK',
        jumlah: p.qris,
        dari_kantong: 'PEMBELI',
        ke_kantong: 'QRIS',
        kategori: 'QRIS Harian',
        catatan: 'Pembayaran pembeli lewat QRIS',
        dibuat_oleh: anakId,
      });
    }

    if (p.retur > 0) {
      await KejadianModel.create({
        tanggal: tgl,
        jenis: 'RETUR',
        jumlah: p.retur,
        dari_kantong: 'LACI',
        ke_kantong: 'PEMBELI',
        kategori: 'Salah Ukuran',
        catatan: 'Pembeli tukar/retur plastik salah ukuran',
        dibuat_oleh: ibuId,
      });
    }
  }

  // 9. Kulakan Utang (dengan jatuh tempo dalam 7 hari ke depan) & Bayar Utang
  await KejadianModel.create({
    tanggal: addDaysWib(today, -10),
    jenis: 'KULAKAN_UTANG',
    jumlah: 1_200_000,
    dari_kantong: 'UTANG_SUPPLIER',
    ke_kantong: 'BARANG',
    supplier_id: supJaya,
    jatuh_tempo: addDaysWib(today, 2), // Jatuh tempo 2 hari lagi!
    kategori: 'Plastik & Kresek',
    catatan: 'Kulakan bal-balan kresek hitam & putih',
    dibuat_oleh: ibuId,
    rincian_barang: [
      { barang_id: barangIds[0], jumlah: 80, harga_satuan: 8_200 },
      { barang_id: barangIds[1], jumlah: 50, harga_satuan: 11_000 },
    ],
  });

  await KejadianModel.create({
    tanggal: addDaysWib(today, -6),
    jenis: 'BAYAR_UTANG',
    jumlah: 500_000,
    dari_kantong: 'KAS_IBU',
    ke_kantong: 'UTANG_SUPPLIER',
    supplier_id: supJaya,
    kategori: 'Cicilan Utang',
    catatan: 'Bayar sebagian utang Toko Jaya',
    dibuat_oleh: ibuId,
  });

  await KejadianModel.create({
    tanggal: addDaysWib(today, -5),
    jenis: 'KULAKAN_UTANG',
    jumlah: 850_000,
    dari_kantong: 'UTANG_SUPPLIER',
    ke_kantong: 'BARANG',
    supplier_id: supSinar,
    jatuh_tempo: addDaysWib(today, 5), // Jatuh tempo 5 hari lagi!
    kategori: 'Kemasan Makanan',
    catatan: 'Stok kertas nasi & sterofoam',
    dibuat_oleh: ibuId,
    rincian_barang: [
      { barang_id: barangIds[9], jumlah: 20, harga_satuan: 22_000 },
      { barang_id: barangIds[10], jumlah: 15, harga_satuan: 27_000 },
    ],
  });

  await KejadianModel.create({
    tanggal: addDaysWib(today, -8),
    jenis: 'KULAKAN_TUNAI',
    jumlah: 650_000,
    dari_kantong: 'KAS_IBU',
    ke_kantong: 'BARANG',
    supplier_id: supBudi,
    kategori: 'Perabotan Rumah',
    catatan: 'Kulakan ember & gayung bayar dari Kas Ibu',
    dibuat_oleh: ibuId,
    rincian_barang: [
      { barang_id: barangIds[13], jumlah: 15, harga_satuan: 20_000 },
      { barang_id: barangIds[14], jumlah: 20, harga_satuan: 7_500 },
      { barang_id: barangIds[15], jumlah: 18, harga_satuan: 11_000 },
    ],
  });

  // 10. Kasbon & Pelunasan Kasbon
  await KejadianModel.create({
    tanggal: addDaysWib(today, -7),
    jenis: 'KASBON_BARU',
    jumlah: 75_000,
    dari_kantong: 'BARANG',
    ke_kantong: 'KASBON',
    pembeli_id: pemSri,
    catatan: 'Ambil kresek & plastik kuah bakso',
    dibuat_oleh: ibuId,
  });
  await KejadianModel.create({
    tanggal: addDaysWib(today, -4),
    jenis: 'PELUNASAN_KASBON',
    jumlah: 50_000,
    dari_kantong: 'KASBON',
    ke_kantong: 'LACI',
    pembeli_id: pemSri,
    catatan: 'Bu Sri cicil kasbon',
    dibuat_oleh: ibuId,
  });
  await KejadianModel.create({
    tanggal: addDaysWib(today, -3),
    jenis: 'KASBON_BARU',
    jumlah: 60_000,
    dari_kantong: 'BARANG',
    ke_kantong: 'KASBON',
    pembeli_id: pemAhmad,
    catatan: 'Gelas 16 oz 6 slop + sedotan',
    dibuat_oleh: ibuId,
  });
  await KejadianModel.create({
    tanggal: addDaysWib(today, -2),
    jenis: 'KASBON_BARU',
    jumlah: 45_000,
    dari_kantong: 'BARANG',
    ke_kantong: 'KASBON',
    pembeli_id: pemTini,
    catatan: 'Kertas nasi + karet',
    dibuat_oleh: ibuId,
  });

  // 11. Hari ini (H-0): catat 2 kejadian siang, tapi BELUM Tutup Hari
  await KejadianModel.create({
    tanggal: today,
    jenis: 'BIAYA_TOKO',
    jumlah: 5_000,
    dari_kantong: 'LACI',
    ke_kantong: 'BIAYA_TOKO',
    kategori: 'Retribusi Pasar',
    catatan: 'Retribusi pagi',
    dibuat_oleh: ibuId,
  });
  await KejadianModel.create({
    tanggal: today,
    jenis: 'PRIVE',
    jumlah: 20_000,
    dari_kantong: 'LACI',
    ke_kantong: 'PRIVE',
    kategori: 'Makan',
    catatan: 'Makan siang ayah',
    dibuat_oleh: ibuId,
  });

  console.log('✓ Seed 2 minggu selesai!');
  console.log('  Login Ibu  : username = ibu  | password = ibu123');
  console.log('  Login Anak : username = anak | password = anak123');
}

seed()
  .then(async () => {
    await db.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Gagal menjalankan seed:', err);
    await db.end();
    process.exit(1);
  });
