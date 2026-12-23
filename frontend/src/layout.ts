// ==========================================
// Kerangka halaman: sidebar (bisa buka/tutup), header, footer.
// Dipasang otomatis oleh umum.ts. Setiap halaman cukup punya:
//   <body data-halaman="barang" data-judul="Barang & Harga" data-keterangan="...">
//     <div class="konten"> ...isi halaman... </div>
// ==========================================

export const NAMA_TOKO = 'Berkah Jaya';

// Ikon garis sederhana (SVG sendiri, tanpa CDN)
const IKON: Record<string, string> = {
    beranda: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    tutup: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    laporan: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
    barang: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
    supplier: '<path d="M3 21V8l9-5 9 5v13"/><path d="M9 21v-7h6v7"/><path d="M3 11h18"/>',
    opname: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/>',
    dataLama: '<path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 8h8"/><path d="M8 12h6"/>',
    cetak: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    menu: '<path d="M3 6h18"/><path d="M3 12h18"/><path d="M3 18h18"/>',
    kalender: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 3v4"/><path d="M16 3v4"/>',
    toko: '<path d="M3 9 5 4h14l2 5"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v9h14v-9"/><path d="M10 21v-5h4v5"/>',
};

export function ikon(nama: string, ukuran = 20): string {
    return `<svg class="ikon" width="${ukuran}" height="${ukuran}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[nama] ?? ''}</svg>`;
}

const MENU = [
    { grup: 'Harian', item: [
        { id: 'beranda', label: 'Beranda', href: 'index.html', ikon: 'beranda' },
        { id: 'tutup-hari', label: 'Tutup Hari', href: 'tutup-hari.html', ikon: 'tutup' },
    ] },
    { grup: 'Laporan', item: [
        { id: 'laporan', label: 'Laporan', href: 'laporan.html', ikon: 'laporan' },
    ] },
    { grup: 'Data toko', item: [
        { id: 'barang', label: 'Barang & Harga', href: 'barang.html', ikon: 'barang' },
        { id: 'supplier', label: 'Supplier & Utang', href: 'supplier.html', ikon: 'supplier' },
        { id: 'stok-opname', label: 'Stok Opname', href: 'stok-opname.html', ikon: 'opname' },
        { id: 'data-lama', label: 'Data Lama', href: 'data-lama.html', ikon: 'dataLama' },
    ] },
    { grup: 'Lainnya', item: [
        { id: 'cetak-harga', label: 'Cetak Harga', href: 'cetak-harga.html', ikon: 'cetak' },
    ] },
];

const KUNCI_SIDEBAR = 'sidebar-kecil';

function isLayarKecil(): boolean {
    return window.matchMedia('(max-width: 1023px)').matches;
}

function tanggalHariIniPendek(): string {
    return new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'short', year: 'numeric',
    }).format(new Date());
}

export function pasangLayout(): void {
    const body = document.body;
    const halaman = body.dataset.halaman ?? '';
    const judul = body.dataset.judul ?? NAMA_TOKO;
    const keterangan = body.dataset.keterangan ?? '';
    const konten = document.querySelector('.konten');
    if (!konten) return;

    document.title = `${judul} - ${NAMA_TOKO}`;
    if (localStorage.getItem(KUNCI_SIDEBAR) === '1') body.classList.add('sidebar-kecil');

    const menuHtml = MENU.map((g) => `
        <div class="nav-grup">${g.grup}</div>
        ${g.item.map((m) => `
          <a href="${m.href}" class="nav-item${m.id === halaman ? ' aktif' : ''}" title="${m.label}"
             ${m.id === halaman ? 'aria-current="page"' : ''}>
            ${ikon(m.ikon)}<span class="nav-teks">${m.label}</span>
          </a>`).join('')}`).join('');

    const app = document.createElement('div');
    app.className = 'app';
    app.innerHTML = `
      <aside class="sidebar no-print" id="sidebar">
        <a href="index.html" class="brand">
          <span class="brand-logo">${ikon('toko', 22)}</span>
          <span class="brand-teks"><b>${NAMA_TOKO}</b><small>Toko Plastik</small></span>
        </a>
        <nav class="nav">${menuHtml}</nav>
        <div class="sidebar-bawah nav-teks">Catatan keuangan toko</div>
      </aside>
      <div class="sidebar-overlay no-print" id="sidebarOverlay"></div>
      <div class="utama">
        <header class="topbar no-print">
          <button type="button" class="btn-ikon" id="btnSidebar" aria-label="Buka / tutup menu">${ikon('menu', 22)}</button>
          <div class="topbar-judul">
            <div class="remah">${NAMA_TOKO} / ${judul}</div>
            <h1>${judul}</h1>
          </div>
          <div class="topbar-kanan">
            <span class="chip-tanggal">${ikon('kalender', 16)}<span>${tanggalHariIniPendek()}</span></span>
            ${halaman !== 'tutup-hari' ? `<a href="tutup-hari.html" class="tombol btn-simpan btn-topbar">${ikon('tutup', 18)}<span>Tutup Hari</span></a>` : ''}
          </div>
        </header>
        <main class="isi">
          ${keterangan ? `<p class="keterangan-halaman">${keterangan}</p>` : ''}
        </main>
        <footer class="footer no-print">
          <span>© ${new Date().getFullYear()} Toko ${NAMA_TOKO}</span>
          <span>Catatan keuangan toko plastik, versi 1.0</span>
        </footer>
      </div>`;

    body.prepend(app);
    (app.querySelector('.isi') as HTMLElement).appendChild(konten);

    const btnSidebar = app.querySelector('#btnSidebar') as HTMLButtonElement;
    const overlay = app.querySelector('#sidebarOverlay') as HTMLDivElement;

    btnSidebar.addEventListener('click', () => {
        if (isLayarKecil()) {
            body.classList.toggle('sidebar-buka');
        } else {
            body.classList.toggle('sidebar-kecil');
            localStorage.setItem(KUNCI_SIDEBAR, body.classList.contains('sidebar-kecil') ? '1' : '0');
        }
    });
    overlay.addEventListener('click', () => body.classList.remove('sidebar-buka'));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') body.classList.remove('sidebar-buka');
    });
}
