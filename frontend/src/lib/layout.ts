import { apiGet, apiPost } from './api.ts';
import { escapeHtml, formatTanggalId, getTodayWib } from './format.ts';
import { ICONS } from './icons.ts';
import {
  initTheme,
  isDarkMode,
  isExtraLargeFont,
  toggleFontScale,
  toggleTheme,
} from './theme.ts';

export interface SessionUser {
  id: number;
  username: string;
  nama_lengkap: string;
  peran: 'IBU' | 'ANAK';
}

export interface PengaturanToko {
  id: number;
  nama_toko: string;
  fitur_kasbon_aktif: boolean;
  periode_bobot_bulan: number;
  margin_manual_persen: number | null;
  receh_awal_laci: number;
  saldo_awal_kas_ibu: number;
  saldo_awal_qris: number;
}

export interface AppContext {
  user: SessionUser;
  pengaturan: PengaturanToko;
}

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: (cls?: string) => string;
  group: 'Harian' | 'Toko & Utang' | 'Laporan & Alat' | 'Sistem';
  utamanya?: boolean;
  sembunyiJikaKasbonMati?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'beranda', label: 'Beranda', href: '/index.html', icon: ICONS.home, group: 'Harian', utamanya: true },
  { id: 'tutup-hari', label: 'Tutup Hari', href: '/tutup-hari.html', icon: ICONS.moon, group: 'Harian', utamanya: true },
  { id: 'kejadian', label: 'Catat Kejadian', href: '/kejadian.html', icon: ICONS.editNote, group: 'Harian', utamanya: true },

  { id: 'supplier', label: 'Utang Supplier', href: '/supplier.html', icon: ICONS.receipt, group: 'Toko & Utang' },
  { id: 'kasbon', label: 'Kasbon Pembeli', href: '/kasbon.html', icon: ICONS.book, group: 'Toko & Utang', sembunyiJikaKasbonMati: true },
  { id: 'barang', label: 'Daftar Barang', href: '/barang.html', icon: ICONS.box, group: 'Toko & Utang' },

  { id: 'laporan', label: 'Laporan', href: '/laporan.html', icon: ICONS.chart, group: 'Laporan & Alat', utamanya: true },
  { id: 'stok-opname', label: 'Stok Opname', href: '/stok-opname.html', icon: ICONS.clipboard, group: 'Laporan & Alat' },
  { id: 'data-lama', label: 'Data Lama', href: '/data-lama.html', icon: ICONS.archive, group: 'Laporan & Alat' },
  { id: 'impor-qris', label: 'Impor QRIS', href: '/impor-qris.html', icon: ICONS.qr, group: 'Laporan & Alat' },
  { id: 'cetak-harga', label: 'Cetak Harga', href: '/cetak-harga.html', icon: ICONS.printer, group: 'Laporan & Alat' },

  { id: 'pengaturan', label: 'Pengaturan', href: '/pengaturan.html', icon: ICONS.settings, group: 'Sistem' },
];

const PAGE_TITLES: Record<string, string> = {
  beranda: 'Beranda',
  'tutup-hari': 'Tutup Hari',
  kejadian: 'Catat Kejadian',
  supplier: 'Supplier & Utang',
  kasbon: 'Kasbon Pembeli',
  barang: 'Daftar Barang',
  laporan: 'Laporan Keuangan',
  'stok-opname': 'Stok Opname',
  'data-lama': 'Data Lama (Buku Ibu)',
  'impor-qris': 'Impor QRIS CSV',
  'cetak-harga': 'Cetak Daftar Harga',
  pengaturan: 'Pengaturan Toko',
};

const SIDEBAR_STORAGE_KEY = 'toko_plastik_sidebar_collapsed';

function initSidebarState(): void {
  try {
    if (localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1') {
      document.documentElement.classList.add('sidebar-collapsed');
    } else {
      document.documentElement.classList.remove('sidebar-collapsed');
    }
  } catch {
    // Abaikan
  }
}

function toggleSidebar(): void {
  const collapsed = document.documentElement.classList.toggle('sidebar-collapsed');
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? '1' : '0');
  } catch {
    // Abaikan
  }
}

export function showToast(message: string, type: 'success' | 'error' | 'info' = 'success'): void {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'fixed top-4 right-4 left-4 md:left-auto md:w-[26rem] z-50 flex flex-col gap-2.5 pointer-events-none no-print';
    document.body.appendChild(container);
  }

  const colors =
    type === 'error'
      ? 'bg-rose-600 text-white border-rose-500/40'
      : type === 'info'
        ? 'bg-sky-600 text-white border-sky-500/40'
        : 'bg-emerald-600 text-white border-emerald-500/40';

  const el = document.createElement('div');
  el.className = `toast-enter pointer-events-auto rounded-2xl border px-5 py-4 shadow-xl text-base font-bold flex items-center justify-between gap-3 ${colors}`;
  el.innerHTML = `
    <span>${escapeHtml(message)}</span>
    <button type="button" class="text-white/85 hover:text-white leading-none p-1">${ICONS.close('w-5 h-5')}</button>
  `;
  el.querySelector('button')?.addEventListener('click', () => el.remove());
  container.appendChild(el);

  setTimeout(() => {
    el.remove();
  }, 5000);
}

function renderThemeButtonContent(dark: boolean): string {
  return dark
    ? `${ICONS.sun('w-5 h-5 text-amber-300')}<span class="hidden lg:inline">Terang</span>`
    : `${ICONS.moon('w-5 h-5 text-emerald-700')}<span class="hidden lg:inline">Gelap</span>`;
}

function renderFontButtonContent(xlarge: boolean): string {
  return xlarge
    ? `<span class="font-extrabold text-base">A-</span><span class="hidden lg:inline">Normal</span>`
    : `<span class="font-extrabold text-base">A+</span><span class="hidden lg:inline">Lebih Besar</span>`;
}

/**
 * Inisialisasi tema, ukuran huruf besar ramah orang tua, autentikasi,
 * Sidebar modern (bisa dibuka/tutup di desktop), Topbar, dan Bottom Nav (mobile).
 */
export async function initProtectedPage(activePageId: string): Promise<AppContext> {
  initTheme();
  initSidebarState();

  const res = await apiGet<AppContext>('/api/auth/me');
  const ctx = res.data!;

  const visibleItems = NAV_ITEMS.filter(
    (item) => !(item.sembunyiJikaKasbonMati && !ctx.pengaturan.fitur_kasbon_aktif)
  );

  const groups: Array<NavItem['group']> = ['Harian', 'Toko & Utang', 'Laporan & Alat', 'Sistem'];
  const sidebarGroupsHtml = groups
    .map((groupName) => {
      const items = visibleItems.filter((i) => i.group === groupName);
      if (items.length === 0) return '';
      const linksHtml = items
        .map((item) => {
          const isActive = item.id === activePageId;
          const activeClass = isActive
            ? 'sidebar-link-active font-extrabold'
            : 'sidebar-link font-bold';
          return `
            <a href="${item.href}" class="flex items-center gap-3.5 px-4 py-3 rounded-xl text-base ${activeClass}">
              <span class="shrink-0 ${isActive ? 'text-white' : 'text-emerald-600'}">${item.icon('w-[22px] h-[22px]')}</span>
              <span class="truncate">${item.label}</span>
            </a>
          `;
        })
        .join('');
      return `
        <div class="space-y-1.5">
          <p class="px-4 text-xs font-extrabold uppercase tracking-wider text-slate-400">${groupName}</p>
          ${linksHtml}
        </div>
      `;
    })
    .join('');

  const pageTitle = PAGE_TITLES[activePageId] || ctx.pengaturan.nama_toko;
  const inisial = ctx.user.nama_lengkap.slice(0, 1).toUpperCase();
  const darkNow = isDarkMode();
  const xlargeNow = isExtraLargeFont();

  const headerSlot = document.getElementById('appHeader');
  if (headerSlot) {
    headerSlot.innerHTML = `
      <!-- SIDEBAR DESKTOP (w-72 = 18rem agar huruf besar lega) -->
      <aside class="app-sidebar hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 z-30 no-print">
        <div class="h-[74px] px-5 flex items-center gap-3.5 border-b border-slate-100 shrink-0">
          <a href="/index.html" class="flex items-center gap-3.5 min-w-0">
            <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center shadow-md shadow-emerald-600/25 shrink-0">
              ${ICONS.brand('w-6 h-6')}
            </div>
            <div class="min-w-0">
              <p class="font-extrabold text-base text-slate-900 truncate leading-tight">${escapeHtml(ctx.pengaturan.nama_toko)}</p>
              <p class="text-xs font-bold text-emerald-600">Catatan Uang</p>
            </div>
          </a>
        </div>

        <nav class="flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
          ${sidebarGroupsHtml}
        </nav>

        <div class="p-3.5 border-t border-slate-100 shrink-0">
          <div class="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 border border-slate-200 px-3.5 py-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-full bg-emerald-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                ${escapeHtml(inisial)}
              </div>
              <div class="min-w-0">
                <p class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(ctx.user.nama_lengkap)}</p>
                <p class="text-xs text-slate-500">${ctx.user.peran === 'ANAK' ? 'Admin' : 'Utama'}</p>
              </div>
            </div>
            <button type="button" data-logout title="Keluar" class="p-2.5 rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition">
              ${ICONS.logout('w-5 h-5')}
            </button>
          </div>
        </div>
      </aside>

      <!-- TOPBAR (Desktop + Mobile) -->
      <header class="app-topbar sticky top-0 z-20 no-print">
        <div class="max-w-6xl mx-auto px-4 h-[74px] flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <button
              type="button"
              id="btnToggleSidebar"
              title="Buka / Tutup Sidebar"
              class="hidden md:inline-flex h-12 w-12 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 items-center justify-center shrink-0 transition"
            >
              ${ICONS.menu('w-6 h-6')}
            </button>
            <a href="/index.html" class="md:hidden w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center shadow-sm shrink-0">
              ${ICONS.brand('w-5 h-5')}
            </a>
            <div class="min-w-0">
              <p class="font-extrabold text-lg sm:text-xl text-slate-900 truncate leading-tight">${escapeHtml(pageTitle)}</p>
              <p class="text-xs font-semibold text-slate-500 truncate">${formatTanggalId(getTodayWib(), true)}</p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              id="btnToggleFont"
              class="h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-bold inline-flex items-center gap-1.5 transition"
              title="Perbesar / Kembalikan Ukuran Huruf"
            >
              ${renderFontButtonContent(xlargeNow)}
            </button>

            <button
              type="button"
              id="btnToggleTheme"
              class="h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-bold inline-flex items-center gap-2 transition"
              title="Ganti Mode Terang / Gelap"
            >
              ${renderThemeButtonContent(darkNow)}
            </button>

            <a
              href="/tutup-hari.html"
              class="hidden sm:inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-sm shadow-emerald-600/20 transition"
            >
              ${ICONS.moon('w-5 h-5')}
              <span>Tutup Hari</span>
            </a>

            <button
              type="button"
              data-logout
              title="Keluar"
              class="md:hidden h-11 w-11 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:text-rose-600 inline-flex items-center justify-center transition"
            >
              ${ICONS.logout('w-5 h-5')}
            </button>
          </div>
        </div>
      </header>
    `;

    // Bungkus <main> dengan .app-main-wrap agar ikut bergeser halus saat sidebar dibuka/ditutup
    const mainEl = document.querySelector('main');
    if (mainEl && !mainEl.parentElement?.classList.contains('app-main-wrap')) {
      const wrapper = document.createElement('div');
      wrapper.className = 'app-main-wrap';
      mainEl.parentNode?.insertBefore(wrapper, mainEl);
      wrapper.appendChild(mainEl);
    }

    document.getElementById('btnToggleSidebar')?.addEventListener('click', toggleSidebar);

    const btnFont = document.getElementById('btnToggleFont');
    btnFont?.addEventListener('click', () => {
      const next = toggleFontScale();
      btnFont.innerHTML = renderFontButtonContent(next === 'ekstra');
    });

    const btnTheme = document.getElementById('btnToggleTheme');
    btnTheme?.addEventListener('click', () => {
      const next = toggleTheme();
      btnTheme.innerHTML = renderThemeButtonContent(next === 'dark');
    });

    document.querySelectorAll('[data-logout]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await apiPost('/api/auth/logout', {});
        } finally {
          window.location.href = '/login.html';
        }
      });
    });
  }

  // Bottom Navigation khusus HP (lebih tinggi, ikon & tulisan besar) + Drawer 2 kolom lega
  let mobileNav = document.getElementById('mobileBottomNav');
  if (!mobileNav) {
    mobileNav = document.createElement('div');
    mobileNav.id = 'mobileBottomNav';
    mobileNav.className = 'no-print';
    document.body.appendChild(mobileNav);
  }

  const mainMobileItems = visibleItems.filter((i) => i.utamanya);
  const allMenuGrid = visibleItems
    .map((item) => {
      const active = item.id === activePageId
        ? 'bg-emerald-50 border-emerald-400 text-emerald-800 font-extrabold'
        : 'bg-white border-slate-200 text-slate-800 font-bold';
      return `
        <a href="${item.href}" class="flex items-center gap-3 p-4 rounded-2xl border transition ${active}">
          <span class="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">${item.icon('w-6 h-6')}</span>
          <span class="text-sm leading-tight">${item.label}</span>
        </a>
      `;
    })
    .join('');

  mobileNav.innerHTML = `
    <div id="mobileMenuDrawer" class="hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden flex items-end">
      <div class="bg-slate-50 w-full rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto shadow-2xl border-t border-slate-200">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h3 class="font-extrabold text-lg text-slate-900">Semua Menu</h3>
            <p class="text-xs text-slate-500">Masuk sebagai ${escapeHtml(ctx.user.nama_lengkap)}</p>
          </div>
          <button type="button" id="btnCloseDrawer" class="w-11 h-11 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center">
            ${ICONS.close('w-6 h-6')}
          </button>
        </div>
        <div class="grid grid-cols-2 gap-3">
          ${allMenuGrid}
        </div>
      </div>
    </div>

    <nav class="app-bottom-nav md:hidden fixed bottom-0 left-0 right-0 z-30 shadow-lg">
      <div class="grid grid-cols-5 h-20 px-1">
        ${mainMobileItems
          .map((item) => {
            const active = item.id === activePageId
              ? 'text-emerald-600 font-extrabold'
              : 'text-slate-600 font-semibold';
            return `
              <a href="${item.href}" class="flex flex-col items-center justify-center gap-1 text-xs ${active}">
                <span>${item.icon('w-6 h-6')}</span>
                <span class="truncate max-w-full px-0.5">${item.label.replace('Catat ', '')}</span>
              </a>
            `;
          })
          .join('')}
        <button type="button" id="btnOpenDrawer" class="flex flex-col items-center justify-center gap-1 text-xs text-slate-600 font-semibold">
          <span>${ICONS.menu('w-6 h-6')}</span>
          <span>Menu</span>
        </button>
      </div>
    </nav>
  `;

  const drawer = document.getElementById('mobileMenuDrawer');
  document.getElementById('btnOpenDrawer')?.addEventListener('click', () => drawer?.classList.remove('hidden'));
  document.getElementById('btnCloseDrawer')?.addEventListener('click', () => drawer?.classList.add('hidden'));
  drawer?.addEventListener('click', (e) => {
    if (e.target === drawer) drawer.classList.add('hidden');
  });

  document.body.classList.add('has-bottom-nav');

  return ctx;
}
