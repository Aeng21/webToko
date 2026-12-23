import { apiGet, apiPut } from '../lib/api.ts';
import { initProtectedPage, PengaturanToko, showToast } from '../lib/layout.ts';
import { formatAngka, parseRupiah } from '../lib/format.ts';
import { initAllRupiahInputs } from '../lib/rupiahInput.ts';

const formPengaturan = document.getElementById('formPengaturan') as HTMLFormElement;
const namaToko = document.getElementById('namaToko') as HTMLInputElement;
const fiturKasbonAktif = document.getElementById('fiturKasbonAktif') as HTMLInputElement;
const periodeBobotBulan = document.getElementById('periodeBobotBulan') as HTMLInputElement;
const marginManualPersen = document.getElementById('marginManualPersen') as HTMLInputElement;
const recehAwalLaci = document.getElementById('recehAwalLaci') as HTMLInputElement;
const saldoAwalKasIbu = document.getElementById('saldoAwalKasIbu') as HTMLInputElement;
const saldoAwalQris = document.getElementById('saldoAwalQris') as HTMLInputElement;

async function loadPengaturan() {
  const res = await apiGet<PengaturanToko>('/api/pengaturan');
  const p = res.data!;
  namaToko.value = p.nama_toko;
  fiturKasbonAktif.checked = p.fitur_kasbon_aktif;
  periodeBobotBulan.value = String(p.periode_bobot_bulan);
  marginManualPersen.value = p.margin_manual_persen !== null ? String(p.margin_manual_persen) : '';
  recehAwalLaci.value = formatAngka(p.receh_awal_laci);
  saldoAwalKasIbu.value = formatAngka(p.saldo_awal_kas_ibu);
  saldoAwalQris.value = formatAngka(p.saldo_awal_qris);
}

formPengaturan.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiPut('/api/pengaturan', {
      nama_toko: namaToko.value.trim(),
      fitur_kasbon_aktif: fiturKasbonAktif.checked,
      periode_bobot_bulan: Number(periodeBobotBulan.value),
      margin_manual_persen: marginManualPersen.value.trim() === '' ? null : Number(marginManualPersen.value),
      receh_awal_laci: parseRupiah(recehAwalLaci.value),
      saldo_awal_kas_ibu: parseRupiah(saldoAwalKasIbu.value),
      saldo_awal_qris: parseRupiah(saldoAwalQris.value),
    });
    showToast('Pengaturan berhasil disimpan!');
    // Muat ulang agar perubahan menu (kasbon / nama toko) langsung tampil
    setTimeout(() => window.location.reload(), 600);
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.', 'error');
  }
});

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await initProtectedPage('pengaturan');
    initAllRupiahInputs();
    await loadPengaturan();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat pengaturan.', 'error');
  }
});
