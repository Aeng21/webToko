import { apiGet } from '../lib/api.ts';
import { initProtectedPage, showToast } from '../lib/layout.ts';
import { escapeHtml, formatRupiah, formatTanggalId, getTodayWib } from '../lib/format.ts';

interface BarangCetak {
  id: number;
  nama: string;
  kategori: string;
  satuan: string;
  harga_jual: number;
}

let allBarang: BarangCetak[] = [];
const filterKatCetak = document.getElementById('filterKatCetak') as HTMLSelectElement;
const kontenCetak = document.getElementById('kontenCetak') as HTMLDivElement;

function renderDaftarHarga() {
  const selectedKat = filterKatCetak.value;
  const filtered = selectedKat ? allBarang.filter((b) => b.kategori === selectedKat) : allBarang;

  if (filtered.length === 0) {
    kontenCetak.innerHTML = `<p class="text-center text-slate-400 py-10">Belum ada data barang untuk dicetak.</p>`;
    return;
  }

  // Kelompokkan per kategori
  const grouped = new Map<string, BarangCetak[]>();
  for (const b of filtered) {
    const list = grouped.get(b.kategori) || [];
    list.push(b);
    grouped.set(b.kategori, list);
  }

  kontenCetak.innerHTML = Array.from(grouped.entries())
    .map(([kategori, items]) => {
      const rowsHtml = items
        .map(
          (item) => `
            <tr class="border-b-2 border-slate-300">
              <td class="py-2.5 pr-4 text-xl font-bold text-slate-900">
                ${escapeHtml(item.nama)}
                <span class="text-base font-medium text-slate-600">(${escapeHtml(item.satuan)})</span>
              </td>
              <td class="py-2.5 pl-4 text-right text-2xl font-black text-slate-950 whitespace-nowrap">
                ${formatRupiah(item.harga_jual)}
              </td>
            </tr>
          `
        )
        .join('');

      return `
        <section class="kategori-blok">
          <h3 class="bg-slate-900 text-white px-4 py-2 text-lg font-extrabold uppercase tracking-wider rounded-t-lg">
            ${escapeHtml(kategori)}
          </h3>
          <table class="w-full border-collapse">
            <tbody>${rowsHtml}</tbody>
          </table>
        </section>
      `;
    })
    .join('');
}

filterKatCetak.addEventListener('change', renderDaftarHarga);
document.getElementById('btnPrint')?.addEventListener('click', () => window.print());

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const ctx = await initProtectedPage('cetak-harga');
    (document.getElementById('cetakNamaToko') as HTMLElement).textContent =
      `DAFTAR HARGA — ${ctx.pengaturan.nama_toko}`;
    (document.getElementById('cetakTanggal') as HTMLElement).textContent =
      `Diperbarui: ${formatTanggalId(getTodayWib())}`;

    const [barangRes, katRes] = await Promise.all([
      apiGet<BarangCetak[]>('/api/barang'),
      apiGet<string[]>('/api/barang/kategori'),
    ]);
    allBarang = barangRes.data || [];
    filterKatCetak.innerHTML =
      `<option value="">Semua Kategori</option>` +
      (katRes.data || []).map((k) => `<option value="${escapeHtml(k)}">${escapeHtml(k)}</option>`).join('');
    renderDaftarHarga();
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Gagal memuat daftar harga.', 'error');
  }
});
