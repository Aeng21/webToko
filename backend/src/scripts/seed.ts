// Mengisi contoh barang & supplier (hanya kalau tabelnya masih kosong). Untuk mencoba aplikasi.
import db from '../config/database.js';
import { RowDataPacket } from 'mysql2';
import BarangModel from '../models/barangModel.js';
import SupplierModel from '../models/supplierModel.js';

async function seed(): Promise<void> {
  const [b] = await db.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM barang');
  if (Number(b[0].n) === 0) {
    const contoh = [
      { nama: 'Kantong kresek', kategori: 'Kantong', satuan: 'pak', harga_modal: 8000, harga_jual: 10000 },
      { nama: 'Gelas plastik', kategori: 'Gelas', satuan: 'slop', harga_modal: 5000, harga_jual: 7000 },
      { nama: 'Ember', kategori: 'Ember & Baskom', satuan: 'buah', harga_modal: 20000, harga_jual: 30000 },
    ];
    for (const barang of contoh) await BarangModel.create(barang);
    console.log(`${contoh.length} contoh barang ditambahkan.`);
  } else {
    console.log('Tabel barang sudah ada isinya, dilewati.');
  }

  const [s] = await db.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM supplier');
  if (Number(s[0].n) === 0) {
    await SupplierModel.create({ nama: 'Toko Jaya', telepon: null, catatan: null, utang_awal: 0 });
    await SupplierModel.create({ nama: 'Pak Budi', telepon: null, catatan: null, utang_awal: 0 });
    console.log('2 contoh supplier ditambahkan.');
  } else {
    console.log('Tabel supplier sudah ada isinya, dilewati.');
  }
  await db.end();
}

seed().catch((err) => {
  console.error('Gagal mengisi data contoh:', err);
  process.exit(1);
});
