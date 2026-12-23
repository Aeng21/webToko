import { Response } from 'express';
import { z } from 'zod';

// Bantuan kecil yang dipakai semua controller (sama seperti di template viteTS).

export function parseId(rawId: unknown): number | null {
  if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) return null;
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function getErrorMessage(error: unknown): string | undefined {
  if (process.env.NODE_ENV === 'production') return undefined;
  return error instanceof Error ? error.message : String(error);
}

export function kirimGagal(res: Response, pesan: string, error: unknown): void {
  console.error(pesan, error);
  res.status(500).json({ success: false, message: pesan, error: getErrorMessage(error) });
}

export function pesanZod(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join(', ');
}

// Kolom uang: angka bulat Rupiah, tidak boleh minus
export const uang = (label: string) =>
  z.coerce
    .number({ invalid_type_error: `${label} harus angka` })
    .int(`${label} harus angka bulat`)
    .min(0, `${label} tidak boleh minus`)
    .max(2_000_000_000, `${label} terlalu besar`);

export const tanggalWajib = (label = 'Tanggal') =>
  z.string({ required_error: `${label} wajib diisi` }).regex(/^\d{4}-\d{2}-\d{2}$/, `${label} tidak valid`);

export const teksOpsional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} huruf`)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));
