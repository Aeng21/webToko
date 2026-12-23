-- Alternatif npm run db:migrate: impor file ini lewat phpMyAdmin / HeidiSQL.
-- Isinya sama dengan backend/sql/schema.sql.
CREATE DATABASE IF NOT EXISTS toko_plastik_v2 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE toko_plastik_v2;

-- ============================================================
-- Skema database toko_plastik_v2 (versi sederhana)
-- Semua uang = INT Rupiah. Tanggal = DATE (zona Asia/Jakarta).
-- Dijalankan oleh: npm run db:migrate (aman dijalankan berulang)
-- ============================================================

-- Uang awal saat mulai memakai aplikasi (selalu 1 baris, id = 1)
CREATE TABLE IF NOT EXISTS pengaturan_awal (
  id TINYINT PRIMARY KEY,
  receh_awal_laci INT NOT NULL DEFAULT 0,
  uang_awal_ibu INT NOT NULL DEFAULT 0,
  tanggal_mulai DATE NOT NULL
) ENGINE=InnoDB;

-- Satu baris per hari. data_lama = 1 berarti dari buku Ibu (hanya setoran malam)
CREATE TABLE IF NOT EXISTS tutup_hari (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tanggal DATE NOT NULL UNIQUE,
  uang_dibawa_pagi INT NOT NULL DEFAULT 0,
  setoran_malam INT NOT NULL DEFAULT 0,
  receh_ditinggal INT NOT NULL DEFAULT 0,
  qris INT NOT NULL DEFAULT 0,
  data_lama TINYINT(1) NOT NULL DEFAULT 0,
  catatan VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS supplier (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL UNIQUE,
  telepon VARCHAR(30) NULL,
  catatan VARCHAR(255) NULL,
  utang_awal INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS barang (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  kategori VARCHAR(50) NOT NULL DEFAULT 'Lain-lain',
  satuan VARCHAR(30) NOT NULL DEFAULT 'pcs',
  harga_modal INT NOT NULL DEFAULT 0,
  harga_jual INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS riwayat_harga (
  id INT AUTO_INCREMENT PRIMARY KEY,
  barang_id INT NOT NULL,
  harga_modal INT NOT NULL,
  harga_jual INT NOT NULL,
  dicatat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (barang_id) REFERENCES barang(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Tahap 2 (AI skripsi): cerita Ayah yang direkam/diketik. Sekarang masih kosong.
CREATE TABLE IF NOT EXISTS log_cerita_ai (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tanggal DATE NOT NULL,
  sumber ENUM('SUARA','TEKS') NOT NULL,
  teks_cerita TEXT NULL,
  file_suara VARCHAR(255) NULL,
  hasil_ai JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Uang keluar = uang pindah "kantong".
-- Kantong: LACI, KAS_IBU (uang di rumah), UTANG_SUPPLIER, BARANG, BIAYA_TOKO, PRIVE, PEMBELI
CREATE TABLE IF NOT EXISTS kejadian (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tanggal DATE NOT NULL,
  jenis ENUM('KULAKAN_TUNAI','KULAKAN_UTANG','BAYAR_UTANG','BIAYA_TOKO','PRIVE','RETUR') NOT NULL,
  dari_kantong ENUM('LACI','KAS_IBU','UTANG_SUPPLIER') NOT NULL,
  ke_kantong ENUM('BARANG','UTANG_SUPPLIER','BIAYA_TOKO','PRIVE','PEMBELI') NOT NULL,
  jumlah INT NOT NULL,
  supplier_id INT NULL,
  jatuh_tempo DATE NULL,
  catatan VARCHAR(255) NULL,
  foto_nota VARCHAR(255) NULL,
  sumber ENUM('FORM','SUARA','TEKS') NOT NULL DEFAULT 'FORM',
  status ENUM('DRAF','TERKONFIRMASI') NOT NULL DEFAULT 'TERKONFIRMASI',
  log_cerita_id INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_kejadian_tanggal (tanggal),
  FOREIGN KEY (supplier_id) REFERENCES supplier(id) ON DELETE RESTRICT,
  FOREIGN KEY (log_cerita_id) REFERENCES log_cerita_ai(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Rincian barang per kulakan (opsional), untuk bobot margin
CREATE TABLE IF NOT EXISTS kulakan_detail (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kejadian_id INT NOT NULL,
  barang_id INT NOT NULL,
  subtotal INT NOT NULL,
  FOREIGN KEY (kejadian_id) REFERENCES kejadian(id) ON DELETE CASCADE,
  FOREIGN KEY (barang_id) REFERENCES barang(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS stok_opname (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tanggal DATE NOT NULL UNIQUE,
  nilai_hitung INT NOT NULL,
  perkiraan_saat_itu INT NULL,
  catatan VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
