/**
 * Pasang format pemisah ribuan otomatis (contoh: 1380000 -> 1.380.000)
 * pada semua <input data-rupiah> agar ibu mudah membaca angka saat mengetik.
 */
export function formatNilaiInputRupiah(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function bindRupiahInput(input: HTMLInputElement): void {
  if (input.dataset.rupiahBound === '1') return;
  input.dataset.rupiahBound = '1';
  input.setAttribute('inputmode', 'numeric');

  input.addEventListener('input', () => {
    const start = input.selectionStart ?? input.value.length;
    const oldLen = input.value.length;
    const formatted = formatNilaiInputRupiah(input.value);
    input.value = formatted;
    const newLen = formatted.length;
    const nextPos = Math.max(0, start + (newLen - oldLen));
    try {
      input.setSelectionRange(nextPos, nextPos);
    } catch {
      // Abaikan jika browser tidak mendukung setSelectionRange
    }
  });

  if (input.value) {
    input.value = formatNilaiInputRupiah(input.value);
  }
}

export function initAllRupiahInputs(root: Document | HTMLElement = document): void {
  root.querySelectorAll<HTMLInputElement>('input[data-rupiah]').forEach(bindRupiahInput);
}
