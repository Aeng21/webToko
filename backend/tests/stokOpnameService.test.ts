import { describe, it, expect } from 'vitest';
import {
  hitungPerkiraanNilaiBarang,
  hitungSelisihOpname,
} from '../src/models/services/stokOpnameService.js';

describe('stokOpnameService', () => {
  it('menghitung perkiraan nilai barang dan selisih opname dengan benar', () => {
    const perkiraan = hitungPerkiraanNilaiBarang({
      nilai_opname_terakhir: 25_000_000,
      total_kulakan_sejak_opname: 10_000_000,
      total_hpp_perkiraan_sejak_opname: 9_500_000,
    });

    expect(perkiraan).toBe(25_500_000);

    // Jika hasil hitung fisik ternyata 25.100.000 -> selisih -400.000
    expect(hitungSelisihOpname(25_100_000, perkiraan)).toBe(-400_000);
    // Jika hasil hitung fisik 25.800.000 -> selisih +300.000
    expect(hitungSelisihOpname(25_800_000, perkiraan)).toBe(300_000);
  });
});
