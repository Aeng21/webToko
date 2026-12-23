const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const NAMA_BULAN_SINGKAT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatRupiah(nilai: number | null | undefined): string {
  if (nilai === null || nilai === undefined || !Number.isFinite(nilai)) return 'Rp0';
  const bulat = Math.round(nilai);
  const negatif = bulat < 0;
  const absolut = Math.abs(bulat);
  const formatted = absolut.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negatif ? '-' : ''}Rp${formatted}`;
}

export function formatAngka(nilai: number | null | undefined): string {
  if (nilai === null || nilai === undefined || !Number.isFinite(nilai)) return '0';
  const bulat = Math.round(nilai);
  const negatif = bulat < 0;
  const absolut = Math.abs(bulat);
  const formatted = absolut.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negatif ? '-' : ''}${formatted}`;
}

export function parseRupiah(raw: string | number): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? Math.round(raw) : 0;
  const cleaned = raw.replace(/^rp\.?\s*/i, '').replace(/\./g, '').replace(/\s+/g, '');
  const intPart = cleaned.split(',')[0];
  if (!/^-?\d+$/.test(intPart)) return 0;
  return Number(intPart);
}

export function getTodayWib(): string {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(new Date());
}

export function formatTanggalId(dateStr: string | null | undefined, pakaiHari = false): string {
  if (!dateStr) return '-';
  const parts = dateStr.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const dt = new Date(Date.UTC(y, m - 1, d));
  const teks = `${d} ${NAMA_BULAN[m - 1] || m} ${y}`;
  return pakaiHari ? `${NAMA_HARI[dt.getUTCDay()]}, ${teks}` : teks;
}

export function formatTanggalSingkat(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  const parts = dateStr.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  return `${d} ${NAMA_BULAN_SINGKAT[m - 1] || m} ${y}`;
}
