import { defineConfig } from 'vite';
import { resolve } from 'path';

// Satu file HTML per halaman (Multi-Page App)
const halaman = ['index', 'tutup-hari', 'laporan', 'barang', 'supplier', 'stok-opname', 'data-lama', 'cetak-harga'];

export default defineConfig({
  server: {
    port: 2000,
    host: true, // supaya bisa dibuka dari HP di Wi-Fi yang sama
    proxy: {
      '/api': { target: 'http://localhost:3001', changeOrigin: true },
      '/uploads': { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      input: Object.fromEntries(halaman.map((h) => [h, resolve(__dirname, `${h}.html`)])),
    },
  },
});
