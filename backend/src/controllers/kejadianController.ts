import { Request, Response } from 'express';
import { z } from 'zod';
import KejadianModel, { JenisKejadian } from '../models/kejadianModel.js';
import SupplierModel from '../models/supplierModel.js';
import { hapusFotoNota } from '../middlewares/uploadNota.js';
import { kirimGagal, parseId, pesanZod, tanggalWajib, teksOpsional, uang } from '../utils/respon.js';
import { isTanggal } from '../utils/tanggal.js';

// Form "uang keluar" di halaman Tutup Hari.
// Ibu hanya memilih "untuk apa" dan "diambil dari mana"; kantong ditentukan di sini.
const kejadianSchema = z.object({
  tanggal: tanggalWajib(),
  jenis: z.enum(['KULAKAN_TUNAI', 'KULAKAN_UTANG', 'BAYAR_UTANG', 'BIAYA_TOKO', 'PRIVE', 'RETUR'], {
    errorMap: () => ({ message: 'Pilih uang keluar untuk apa' }),
  }),
  dari: z.enum(['LACI', 'KAS_IBU']).optional(),
  jumlah: uang('Jumlah').refine((v) => v > 0, 'Jumlah harus lebih dari 0'),
  supplier_id: z
    .union([z.coerce.number().int().positive(), z.literal(''), z.null()])
    .optional()
    .transform((v) => (typeof v === 'number' ? v : null)),
  jatuh_tempo: z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || isTanggal(v), 'Jatuh tempo tidak valid'),
  catatan: teksOpsional(255),
  rincian: z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v) return [];
      try {
        return JSON.parse(v) as unknown;
      } catch {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Rincian barang tidak valid' });
        return z.NEVER;
      }
    })
    .pipe(z.array(z.object({ barang_id: z.coerce.number().int().positive(), subtotal: uang('Harga rincian') })).max(50)),
});

const KE_KANTONG: Record<JenisKejadian, string> = {
  KULAKAN_TUNAI: 'BARANG',
  KULAKAN_UTANG: 'BARANG',
  BAYAR_UTANG: 'UTANG_SUPPLIER',
  BIAYA_TOKO: 'BIAYA_TOKO',
  PRIVE: 'PRIVE',
  RETUR: 'PEMBELI',
};

class KejadianController {
  static async getByTanggal(req: Request, res: Response): Promise<void> {
    try {
      const tanggal = req.query.tanggal;
      if (!isTanggal(tanggal)) {
        res.status(400).json({ success: false, message: 'Tanggal tidak valid' });
        return;
      }
      res.status(200).json({ success: true, data: await KejadianModel.getByTanggal(tanggal) });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal mengambil uang keluar', error);
    }
  }

  static async create(req: Request, res: Response): Promise<void> {
    const foto = req.file ? `nota/${req.file.filename}` : null;
    const tolak = (status: number, message: string) => {
      hapusFotoNota(foto);
      res.status(status).json({ success: false, message });
    };

    try {
      const parsed = kejadianSchema.safeParse(req.body);
      if (!parsed.success) return tolak(400, pesanZod(parsed.error));
      const d = parsed.data;

      let dari: string;
      if (d.jenis === 'KULAKAN_UTANG') dari = 'UTANG_SUPPLIER';
      else if (d.jenis === 'RETUR') dari = 'LACI';
      else if (d.dari) dari = d.dari;
      else return tolak(400, 'Pilih uang diambil dari laci atau dari uang di rumah');

      const butuhSupplier = d.jenis === 'KULAKAN_UTANG' || d.jenis === 'BAYAR_UTANG';
      if (butuhSupplier && d.supplier_id === null) return tolak(400, 'Pilih toko / supplier-nya');
      if (d.supplier_id !== null && !(await SupplierModel.getById(d.supplier_id))) {
        return tolak(400, 'Supplier tidak ditemukan');
      }

      const isKulakan = d.jenis === 'KULAKAN_TUNAI' || d.jenis === 'KULAKAN_UTANG';
      const rincian = isKulakan ? d.rincian : [];
      const totalRincian = rincian.reduce((t, r) => t + r.subtotal, 0);
      if (totalRincian > d.jumlah) return tolak(400, 'Jumlah rincian barang lebih besar dari total kulakan');

      const id = await KejadianModel.create({
        tanggal: d.tanggal,
        jenis: d.jenis,
        dari_kantong: dari,
        ke_kantong: KE_KANTONG[d.jenis],
        jumlah: d.jumlah,
        supplier_id: d.jenis === 'BIAYA_TOKO' || d.jenis === 'PRIVE' || d.jenis === 'RETUR' ? null : d.supplier_id,
        jatuh_tempo: d.jenis === 'KULAKAN_UTANG' ? d.jatuh_tempo : null,
        catatan: d.catatan,
        foto_nota: foto,
        rincian,
      });
      res.status(201).json({ success: true, message: 'Uang keluar tercatat', data: { id } });
    } catch (error: unknown) {
      hapusFotoNota(foto);
      kirimGagal(res, 'Gagal mencatat uang keluar', error);
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const id = parseId(req.params.id);
      if (id === null) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
      }
      const kejadian = await KejadianModel.getById(id);
      if (!kejadian) {
        res.status(404).json({ success: false, message: 'Data tidak ditemukan' });
        return;
      }
      await KejadianModel.delete(id);
      hapusFotoNota(kejadian.foto_nota);
      res.status(200).json({ success: true, message: 'Uang keluar dihapus' });
    } catch (error: unknown) {
      kirimGagal(res, 'Gagal menghapus uang keluar', error);
    }
  }
}

export default KejadianController;
