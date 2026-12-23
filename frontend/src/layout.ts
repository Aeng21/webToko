// ==========================================
// Kerangka halaman: sidebar (bisa buka/tutup), header, footer.
// Di HP/tablet (< 1024px) sidebar diganti navigasi bawah + lembar "Lainnya".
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
    lainnya: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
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

// Navigasi bawah di HP (urutan kiri ke kanan, Beranda di tengah), sisanya di "Lainnya"
const NAV_BAWAH = ['tutup-hari', 'laporan', 'beranda', 'barang'];
const LABEL_PENDEK: Record<string, string> = { barang: 'Barang' };

const KUNCI_SIDEBAR = 'sidebar-kecil';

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
    if (!konten) { body.classList.add('layout-siap'); return; }

    document.title = `${judul} - ${NAMA_TOKO}`;
    if (localStorage.getItem(KUNCI_SIDEBAR) === '1') body.classList.add('sidebar-kecil');

    const menuHtml = MENU.map((g) => `
        <div class="nav-grup">${g.grup}</div>
        ${g.item.map((m) => `
          <a href="${m.href}" class="nav-item${m.id === halaman ? ' aktif' : ''}" title="${m.label}"
             ${m.id === halaman ? 'aria-current="page"' : ''}>
            ${ikon(m.ikon)}<span class="nav-teks">${m.label}</span>
          </a>`).join('')}`).join('');

    const semuaMenu = MENU.flatMap((g) => g.item);
    const menuUtama = NAV_BAWAH.map((id) => semuaMenu.find((m) => m.id === id)!);
    const menuLain = semuaMenu.filter((m) => !NAV_BAWAH.includes(m.id));
    const diLainnya = menuLain.some((m) => m.id === halaman);

    const navBawahHtml = menuUtama.map((m) => `
        <a href="${m.href}" class="navb-item${m.id === 'beranda' ? ' navb-tengah' : ''}${m.id === halaman ? ' aktif' : ''}" ${m.id === halaman ? 'aria-current="page"' : ''}>
          ${ikon(m.ikon, 24)}<span>${LABEL_PENDEK[m.id] ?? m.label}</span>
        </a>`).join('') + `
        <button type="button" class="navb-item${diLainnya ? ' aktif' : ''}" id="btnLainnya" aria-expanded="false" aria-controls="lembarLainnya">
          ${ikon('lainnya', 24)}<span>Lainnya</span>
        </button>`;

    const lembarHtml = menuLain.map((m) => `
        <a href="${m.href}" class="lembar-item${m.id === halaman ? ' aktif' : ''}" ${m.id === halaman ? 'aria-current="page"' : ''}>
          <span class="lembar-ikon">${ikon(m.ikon, 22)}</span><span>${m.label}</span>
        </a>`).join('');

    const app = document.createElement('div');
    app.className = 'app';
    app.innerHTML = `
      <aside class="sidebar no-print" id="sidebar">
        <a href="index.html" class="brand">
          <span class="brand-logo"><img src="/logo.png" alt="Logo ${NAMA_TOKO}" class="logo-gambar" /></span>
          <span class="brand-teks"><b>${NAMA_TOKO}</b><small>Toko Plastik</small></span>
        </a>
        <nav class="nav">${menuHtml}</nav>
        <div class="sidebar-bawah nav-teks">Catatan keuangan toko</div>
      </aside>
      <div class="utama">
        <header class="topbar no-print">
          <button type="button" class="btn-ikon" id="btnSidebar" aria-label="Buka / tutup menu">${ikon('menu', 22)}</button>
          <a href="index.html" class="topbar-logo" aria-label="${NAMA_TOKO}"><img src="/logo.png" alt="Logo ${NAMA_TOKO}" class="logo-gambar" /></a>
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
      </div>
      <div class="lembar-latar no-print" id="lembarLatar"></div>
      <div class="lembar no-print" id="lembarLainnya" role="dialog" aria-label="Menu lainnya">
        <div class="lembar-judul">Menu lainnya</div>
        ${lembarHtml}
      </div>
      <nav class="nav-bawah no-print" aria-label="Menu utama">${navBawahHtml}</nav>`;

    body.prepend(app);
    (app.querySelector('.isi') as HTMLElement).appendChild(konten);
    body.classList.add('layout-siap');

    // Sidebar di laptop: ciutkan / lebarkan, diingat di localStorage
    const btnSidebar = app.querySelector('#btnSidebar') as HTMLButtonElement;
    btnSidebar.addEventListener('click', () => {
        body.classList.toggle('sidebar-kecil');
        localStorage.setItem(KUNCI_SIDEBAR, body.classList.contains('sidebar-kecil') ? '1' : '0');
    });

    // Lembar "Lainnya" di HP
    const btnLainnya = app.querySelector('#btnLainnya') as HTMLButtonElement;
    const latar = app.querySelector('#lembarLatar') as HTMLDivElement;
    const aturLembar = (buka: boolean): void => {
        body.classList.toggle('lembar-buka', buka);
        btnLainnya.setAttribute('aria-expanded', String(buka));
    };
    btnLainnya.addEventListener('click', () => aturLembar(!body.classList.contains('lembar-buka')));
    latar.addEventListener('click', () => aturLembar(false));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') aturLembar(false);
    });
}
