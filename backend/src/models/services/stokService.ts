// Perkiraan nilai barang di rak. Acuan: 02_SOLUSI_TOKO.md bagian 5.
//   nilai barang = nilai stok opname terakhir + kulakan sejak itu - HPP perkiraan sejak itu
// Tanpa stok opname, titik awalnya tidak diketahui, jadi hasilnya null (belum bisa dihitung).

export function hitungPerkiraanNilaiBarang(input: {
  nilai_opname_terakhir: number | null;
  kulakan_sejak_opname: number;
  penjualan_sejak_opname: number;
  margin: number;
}): { hpp_sejak_opname: number; nilai_barang: number | null } {
  const hpp = Math.round(input.penjualan_sejak_opname * (1 - input.margin));
  if (input.nilai_opname_terakhir === null) {
    return { hpp_sejak_opname: hpp, nilai_barang: null };
  }
  return {
    hpp_sejak_opname: hpp,
    nilai_barang: input.nilai_opname_terakhir + input.kulakan_sejak_opname - hpp,
  };
}
