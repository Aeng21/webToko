// Sisa utang per supplier.
//   sisa utang = utang awal + semua kulakan utang - semua bayar utang
// Jatuh tempo terdekat: pembayaran dianggap melunasi utang paling lama dulu (urut tanggal).
// Kulakan utang pertama yang belum lunas = jatuh tempo yang harus diperhatikan.

export interface MutasiUtang {
  tanggal: string;
  jenis: 'KULAKAN_UTANG' | 'BAYAR_UTANG';
  jumlah: number;
  jatuh_tempo: string | null;
}

export interface HasilUtang {
  total_ambil: number;
  total_bayar: number;
  sisa: number;
  jatuh_tempo_terdekat: string | null;
}

export function hitungUtangSupplier(utangAwal: number, mutasi: MutasiUtang[]): HasilUtang {
  const ambil = mutasi
    .filter((m) => m.jenis === 'KULAKAN_UTANG')
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const totalAmbil = ambil.reduce((t, m) => t + m.jumlah, 0);
  const totalBayar = mutasi.filter((m) => m.jenis === 'BAYAR_UTANG').reduce((t, m) => t + m.jumlah, 0);
  const sisa = utangAwal + totalAmbil - totalBayar;

  // Sisa uang bayar setelah dipakai melunasi utang awal
  let sisaBayar = totalBayar - utangAwal;
  let jatuhTempo: string | null = null;
  for (const m of ambil) {
    if (sisaBayar >= m.jumlah) {
      sisaBayar -= m.jumlah;
      continue;
    }
    sisaBayar = 0;
    if (m.jatuh_tempo && (jatuhTempo === null || m.jatuh_tempo < jatuhTempo)) {
      jatuhTempo = m.jatuh_tempo;
    }
  }

  return {
    total_ambil: totalAmbil,
    total_bayar: totalBayar,
    sisa,
    jatuh_tempo_terdekat: sisa > 0 ? jatuhTempo : null,
  };
}
