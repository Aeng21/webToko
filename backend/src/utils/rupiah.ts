/**
 * Parsing angka Rupiah dari string/number ke INTEGER Rupiah.
 * Menerima format seperti "1380000", "1.380.000", "Rp1.380.000", "Rp 1.380.000".
 */
export function parseRupiah(input: unknown): number | null {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null;
    return Math.round(input);
  }
  if (typeof input !== 'string') return null;

  const trimmed = input.trim();
  if (trimmed === '') return null;

  // Hapus awalan Rp, spasi, dan pemisah ribuan titik
  const cleaned = trimmed
    .replace(/^rp\.?\s*/i, '')
    .replace(/\./g, '')
    .replace(/\s+/g, '');

  // Jika ada koma desimal (mis. "1380000,00"), ambil bagian bulatnya
  const withoutDecimal = cleaned.split(',')[0];

  if (!/^-?\d+$/.test(withoutDecimal)) {
    return null;
  }

  const parsed = Number(withoutDecimal);
  if (!Number.isSafeInteger(parsed)) return null;
  return parsed;
}

/**
 * Format integer Rupiah menjadi "Rp1.380.000" (atau "-Rp50.000").
 */
export function formatRupiah(nilai: number): string {
  const bulat = Math.round(nilai);
  const negatif = bulat < 0;
  const absolut = Math.abs(bulat);
  const formatted = absolut.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negatif ? '-' : ''}Rp${formatted}`;
}
