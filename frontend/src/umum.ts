// ==========================================
// Fungsi kecil yang dipakai semua halaman
// ==========================================
// umum.css dipasang lewat <link> di <head> tiap halaman (supaya tidak ada kedipan tanpa CSS)
import { pasangLayout } from './layout';

pasangLayout();

// Lewat proxy Vite (vite.config.ts), jadi bisa dibuka dari laptop maupun HP
export const API_URL = '/api';

export interface HasilApi<T> {
  success: boolean;
  data: T;
  message?: string;
}

// Memanggil backend. Kalau gagal, melempar Error berisi pesan dari server.
export async function panggilApi<T = unknown>(
  alamat: string,
  pilihan: { method?: string; body?: unknown } = {}
): Promise<HasilApi<T>> {
  const init: RequestInit = { method: pilihan.method ?? 'GET' };
  if (pilihan.body instanceof FormData) {
    init.body = pilihan.body;
  } else if (pilihan.body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(pilihan.body);
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${alamat}`, init);
  } catch {
    throw new Error('Tidak tersambung ke server. Pastikan aplikasi sudah dijalankan (npm run dev).');
  }
  const result = (await res.json().catch(() => ({ success: false, message: 'Jawaban server tidak terbaca' }))) as HasilApi<T>;
  if (!res.ok || !result.success) {
    throw new Error(result.message || 'Terjadi kesalahan');
  }
  return result;
}

export function pesanError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 1500000 -> "Rp 1.500.000"
export function formatRupiah(angka: number | null | undefined): string {
  const n = Math.round(Number(angka ?? 0));
  const teks = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '- ' : ''}Rp ${teks}`;
}

// "1.500.000" -> 1500000 (titik / huruf diabaikan)
export function ambilAngka(teks: string): number {
  const bersih = teks.replace(/[^\d]/g, '');
  return bersih ? Number(bersih) : 0;
}

// Kotak isian uang: otomatis diberi titik ribuan saat diketik
export function pasangInputUang(input: HTMLInputElement): void {
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  input.classList.add('input-uang');
  if (input.placeholder === 'Rp') input.placeholder = '0';
  // Bungkus supaya ada tulisan "Rp" di depan kotak (lihat .uang-wrap di umum.css)
  if (!input.parentElement?.classList.contains('uang-wrap')) {
    const wrap = document.createElement('span');
    wrap.className = 'uang-wrap';
    input.replaceWith(wrap);
    wrap.appendChild(input);
  }
  input.addEventListener('input', () => {
    const angka = ambilAngka(input.value);
    input.value = input.value.trim() === '' ? '' : angka.toLocaleString('id-ID');
  });
}

export function isiInputUang(input: HTMLInputElement, angka: number | null | undefined): void {
  input.value = angka === null || angka === undefined ? '' : Number(angka).toLocaleString('id-ID');
}

const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// "2026-12-01" -> "Selasa, 1 Desember 2026"
export function formatTanggal(tanggal: string | null | undefined, pakaiHari = true): string {
  if (!tanggal) return '-';
  const [th, bl, tg] = tanggal.slice(0, 10).split('-').map(Number);
  const d = new Date(Date.UTC(th, bl - 1, tg));
  const teks = `${tg} ${NAMA_BULAN[bl - 1]} ${th}`;
  return pakaiHari ? `${NAMA_HARI[d.getUTCDay()]}, ${teks}` : teks;
}

export function hariIni(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function tambahHari(tanggal: string, jumlah: number): string {
  const d = new Date(`${tanggal}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jumlah);
  return d.toISOString().slice(0, 10);
}

export const NAMA_JENIS: Record<string, string> = {
  KULAKAN_TUNAI: 'Kulakan (bayar tunai)',
  KULAKAN_UTANG: 'Kulakan (utang)',
  BAYAR_UTANG: 'Bayar utang',
  BIAYA_TOKO: 'Biaya toko',
  PRIVE: 'Makan / rokok / pribadi',
  RETUR: 'Retur ke pembeli',
};

export const NAMA_DARI: Record<string, string> = {
  LACI: 'dari laci',
  KAS_IBU: 'dari uang di rumah',
  UTANG_SUPPLIER: 'belum dibayar',
};
