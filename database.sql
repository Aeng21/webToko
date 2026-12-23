-- ============================================================
-- Skema Database MySQL: Aplikasi Pencatatan Keuangan Toko Plastik
-- Zona waktu: Asia/Jakarta (+07:00)
-- Semua nilai uang disimpan sebagai INTEGER Rupiah (tanpa float)
-- ============================================================

CREATE DATABASE IF NOT EXISTS toko_plastik
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE toko_plastik;

-- Tabel pelacak migrasi
CREATE TABLE IF NOT EXISTS _migrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  filename VARCHAR(255) NOT NULL UNIQUE,
  executed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 1. Pengguna (hanya 2 akun: ibu dan anak)
CREATE TABLE IF NOT EXISTS pengguna (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  nama_lengkap VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  peran ENUM('IBU', 'ANAK') NOT NULL,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Pengaturan Toko (selalu 1 baris, id = 1)
CREATE TABLE IF NOT EXISTS pengaturan (
  id TINYINT PRIMARY KEY DEFAULT 1,
  nama_toko VARCHAR(100) NOT NULL DEFAULT 'Toko Plastik',
  fitur_kasbon_aktif TINYINT(1) NOT NULL DEFAULT 1,
  periode_bobot_bulan INT NOT NULL DEFAULT 3,
  margin_manual_persen DECIMAL(5,2) NULL,
  receh_awal_laci INT NOT NULL DEFAULT 0,
  saldo_awal_kas_ibu INT NOT NULL DEFAULT 0,
  saldo_awal_qris INT NOT NULL DEFAULT 0,
  diperbarui_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Tutup Hari (satu record per tanggal)
CREATE TABLE IF NOT EXISTS tutup_hari (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tanggal DATE NOT NULL UNIQUE,
  uang_dibawa_pagi INT NOT NULL DEFAULT 0,
  setoran_malam INT NOT NULL DEFAULT 0,
  receh_ditinggal INT NOT NULL DEFAULT 0,
  status ENUM('TERBUKA', 'DITUTUP') NOT NULL DEFAULT 'TERBUKA',
  is_data_lama TINYINT(1) NOT NULL DEFAULT 0,
  catatan TEXT NULL,
  dibuat_oleh INT NOT NULL,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  diperbarui_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tutup_hari_tanggal (tanggal),
  INDEX idx_tutup_hari_status (status, is_data_lama),
  CONSTRAINT fk_tutup_hari_pengguna FOREIGN KEY (dibuat_oleh) REFERENCES pengguna(id)
) ENGINE=InnoDB;

-- 4. Supplier (Kulakan & Utang)
CREATE TABLE IF NOT EXISTS supplier (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(120) NOT NULL UNIQUE,
  kontak VARCHAR(60) NULL,
  alamat TEXT NULL,
  utang_awal INT NOT NULL DEFAULT 0,
  catatan TEXT NULL,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 5. Pembeli (Kasbon - opsional)
CREATE TABLE IF NOT EXISTS pembeli (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(120) NOT NULL UNIQUE,
  kontak VARCHAR(60) NULL,
  kasbon_awal INT NOT NULL DEFAULT 0,
  catatan TEXT NULL,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 6. Daftar Barang
CREATE TABLE IF NOT EXISTS barang (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(150) NOT NULL UNIQUE,
  kategori VARCHAR(80) NOT NULL DEFAULT 'Umum',
  satuan VARCHAR(40) NOT NULL DEFAULT 'pcs',
  harga_modal INT NOT NULL DEFAULT 0,
  harga_jual INT NOT NULL DEFAULT 0,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  diperbarui_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_barang_kategori (kategori)
) ENGINE=InnoDB;

-- 7. Riwayat Perubahan Harga Barang
CREATE TABLE IF NOT EXISTS riwayat_harga_barang (
  id INT AUTO_INCREMENT PRIMARY KEY,
  barang_id INT NOT NULL,
  harga_modal_lama INT NOT NULL,
  harga_modal_baru INT NOT NULL,
  harga_jual_lama INT NOT NULL,
  harga_jual_baru INT NOT NULL,
  diubah_oleh INT NOT NULL,
  diubah_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_riwayat_barang (barang_id, diubah_pada),
  CONSTRAINT fk_riwayat_barang FOREIGN KEY (barang_id) REFERENCES barang(id) ON DELETE CASCADE,
  CONSTRAINT fk_riwayat_pengguna FOREIGN KEY (diubah_oleh) REFERENCES pengguna(id)
) ENGINE=InnoDB;

-- 8. Log Cerita AI (Persiapan Tahap 2 - untuk data latih skripsi)
CREATE TABLE IF NOT EXISTS log_cerita_ai (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tanggal DATE NOT NULL,
  teks_asli TEXT NOT NULL,
  file_audio VARCHAR(255) NULL,
  hasil_ai_json JSON NULL,
  hasil_koreksi_json JSON NULL,
  dibuat_oleh INT NOT NULL,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_log_cerita_tanggal (tanggal),
  CONSTRAINT fk_log_cerita_pengguna FOREIGN KEY (dibuat_oleh) REFERENCES pengguna(id)
) ENGINE=InnoDB;

-- 9. Kejadian (Tabel Inti Mutasi Uang & Barang)
CREATE TABLE IF NOT EXISTS kejadian (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tanggal DATE NOT NULL,
  jenis ENUM(
    'BAWA_PAGI',
    'SETORAN_MALAM',
    'KULAKAN_TUNAI',
    'KULAKAN_UTANG',
    'BAYAR_UTANG',
    'BIAYA_TOKO',
    'PRIVE',
    'RETUR',
    'KASBON_BARU',
    'PELUNASAN_KASBON',
    'QRIS_MASUK'
  ) NOT NULL,
  jumlah INT NOT NULL,
  dari_kantong ENUM('LACI','KAS_IBU','QRIS','BARANG','UTANG_SUPPLIER','KASBON','PEMBELI') NULL,
  ke_kantong ENUM('LACI','KAS_IBU','QRIS','BARANG','UTANG_SUPPLIER','KASBON','BIAYA_TOKO','PRIVE','PEMBELI') NULL,
  supplier_id INT NULL,
  pembeli_id INT NULL,
  tutup_hari_id INT NULL,
  kategori VARCHAR(80) NULL,
  catatan TEXT NULL,
  jatuh_tempo DATE NULL,
  foto_nota VARCHAR(255) NULL,
  referensi_eksternal VARCHAR(120) NULL,
  sumber ENUM('FORM','SUARA','TEKS') NOT NULL DEFAULT 'FORM',
  status ENUM('DRAF','TERKONFIRMASI') NOT NULL DEFAULT 'TERKONFIRMASI',
  log_cerita_id INT NULL,
  dibuat_oleh INT NOT NULL,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  diperbarui_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_kejadian_tanggal_status (tanggal, status),
  INDEX idx_kejadian_jenis (jenis, status),
  INDEX idx_kejadian_supplier (supplier_id, jenis),
  INDEX idx_kejadian_pembeli (pembeli_id, jenis),
  INDEX idx_kejadian_jatuh_tempo (jatuh_tempo),
  INDEX idx_kejadian_tutup_hari (tutup_hari_id),
  INDEX idx_kejadian_ref_eksternal (referensi_eksternal),
  CONSTRAINT fk_kejadian_supplier FOREIGN KEY (supplier_id) REFERENCES supplier(id) ON DELETE SET NULL,
  CONSTRAINT fk_kejadian_pembeli FOREIGN KEY (pembeli_id) REFERENCES pembeli(id) ON DELETE SET NULL,
  CONSTRAINT fk_kejadian_tutup_hari FOREIGN KEY (tutup_hari_id) REFERENCES tutup_hari(id) ON DELETE CASCADE,
  CONSTRAINT fk_kejadian_log_cerita FOREIGN KEY (log_cerita_id) REFERENCES log_cerita_ai(id) ON DELETE SET NULL,
  CONSTRAINT fk_kejadian_pengguna FOREIGN KEY (dibuat_oleh) REFERENCES pengguna(id)
) ENGINE=InnoDB;

-- 10. Rincian Barang Kulakan (opsional per kejadian kulakan, untuk hitung bobot margin)
CREATE TABLE IF NOT EXISTS kulakan_detail (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kejadian_id INT NOT NULL,
  barang_id INT NOT NULL,
  jumlah DECIMAL(10,2) NOT NULL,
  harga_satuan INT NOT NULL,
  subtotal INT NOT NULL,
  INDEX idx_kulakan_detail_kejadian (kejadian_id),
  INDEX idx_kulakan_detail_barang (barang_id),
  CONSTRAINT fk_kulakan_detail_kejadian FOREIGN KEY (kejadian_id) REFERENCES kejadian(id) ON DELETE CASCADE,
  CONSTRAINT fk_kulakan_detail_barang FOREIGN KEY (barang_id) REFERENCES barang(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 11. Stok Opname
CREATE TABLE IF NOT EXISTS stok_opname (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tanggal DATE NOT NULL UNIQUE,
  nilai_aktual INT NOT NULL,
  nilai_perkiraan_saat_itu INT NULL,
  selisih INT NULL,
  catatan TEXT NULL,
  dibuat_oleh INT NOT NULL,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_stok_opname_tanggal (tanggal),
  CONSTRAINT fk_stok_opname_pengguna FOREIGN KEY (dibuat_oleh) REFERENCES pengguna(id)
) ENGINE=InnoDB;

-- 12. Sessions (express-mysql-session)
CREATE TABLE IF NOT EXISTS sessions (
  session_id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  expires INT(11) UNSIGNED NOT NULL,
  data MEDIUMTEXT COLLATE utf8mb4_bin
) ENGINE=InnoDB;
