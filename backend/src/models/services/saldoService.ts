// Saldo uang (PASTI selama semua kejadian tercatat). Acuan: 02_SOLUSI_TOKO.md bagian 2 & 5.
//
//   uang di laci  = receh ditinggal pada hari terakhir yang ditutup (atau receh awal laci)
//   uang di Ibu   = uang awal Ibu + semua setoran malam - semua uang dibawa pagi
//                   - semua uang keluar yang diambil dari uang di rumah (KAS_IBU)
//   QRIS          = jumlah semua QRIS (uang di rekening)

export interface InputSaldo {
  receh_awal_laci: number;
  uang_awal_ibu: number;
  tutup_hari: { uang_dibawa_pagi: number; setoran_malam: number; receh_ditinggal: number; qris: number }[];
  receh_terakhir: number | null;
  uang_keluar: { dari_kantong: string; jumlah: number; status?: string }[];
}

export interface HasilSaldo {
  laci: number;
  uang_di_ibu: number;
  qris: number;
}

export function hitungSaldo(input: InputSaldo): HasilSaldo {
  let uangDiIbu = input.uang_awal_ibu;
  let qris = 0;

  for (const hari of input.tutup_hari) {
    uangDiIbu += hari.setoran_malam - hari.uang_dibawa_pagi;
    qris += hari.qris;
  }

  for (const k of input.uang_keluar) {
    if (k.status !== undefined && k.status !== 'TERKONFIRMASI') continue;
    if (k.dari_kantong === 'KAS_IBU') uangDiIbu -= k.jumlah;
  }

  return {
    laci: input.receh_terakhir ?? input.receh_awal_laci,
    uang_di_ibu: uangDiIbu,
    qris,
  };
}
