import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs';

// Kumpulkan semua file .html di root frontend secara otomatis untuk build Multi-Page App (MPA)
function getHtmlInputs(): Record<string, string> {
  const inputs: Record<string, string> = {};
  const files = fs.readdirSync(__dirname);
  for (const file of files) {
    if (file.endsWith('.html')) {
      const name = file.replace(/\.html$/, '');
      inputs[name] = resolve(__dirname, file);
    }
  }
  return inputs;
}

export default defineConfig({
  server: {
    port: 2000,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      input: getHtmlInputs(),
    },
  },
});
