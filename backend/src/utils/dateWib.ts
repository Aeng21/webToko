/**
 * Utilitas tanggal khusus zona waktu Asia/Jakarta (WIB, UTC+7).
 * Semua tanggal bisnis direpresentasikan sebagai string 'YYYY-MM-DD'.
 */

const WIB_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function getTodayWib(): string {
  return WIB_FORMATTER.format(new Date());
}

export function isValidDateStr(str: unknown): str is string {
  if (typeof str !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

export function addDaysWib(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  const yy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function addMonthsWib(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCMonth(date.getUTCMonth() + months);
  const yy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Mengembalikan daftar semua tanggal YYYY-MM-DD dari start s.d. end (inklusif).
 */
export function listDatesBetween(start: string, end: string): string[] {
  if (start > end) return [];
  const result: string[] = [];
  let cursor = start;
  while (cursor <= end) {
    result.push(cursor);
    cursor = addDaysWib(cursor, 1);
  }
  return result;
}

/**
 * Mengembalikan rentang 7 hari (Senin s.d. Minggu) untuk tanggal tertentu.
 */
export function getWeekRangeWib(dateStr: string): { dari: string; sampai: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const dayOfWeek = date.getUTCDay(); // 0 = Minggu, 1 = Senin, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const dari = addDaysWib(dateStr, diffToMonday);
  const sampai = addDaysWib(dari, 6);
  return { dari, sampai };
}

/**
 * Mengembalikan rentang 1 bulan penuh dari string 'YYYY-MM' atau 'YYYY-MM-DD'.
 */
export function getMonthRangeWib(monthOrDate: string): { dari: string; sampai: string } {
  const [y, m] = monthOrDate.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, '0');
  return {
    dari: `${y}-${mm}-01`,
    sampai: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}
