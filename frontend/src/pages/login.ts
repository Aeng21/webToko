import { apiPost } from '../lib/api.ts';
import { ICONS } from '../lib/icons.ts';
import { initTheme, isDarkMode, toggleTheme } from '../lib/theme.ts';

const formLogin = document.getElementById('formLogin') as HTMLFormElement;
const usernameInput = document.getElementById('username') as HTMLInputElement;
const passwordInput = document.getElementById('password') as HTMLInputElement;
const errorBox = document.getElementById('errorBox') as HTMLDivElement;
const btnSubmit = document.getElementById('btnSubmit') as HTMLButtonElement;
const btnLoginTheme = document.getElementById('btnLoginTheme') as HTMLButtonElement | null;

function syncThemeBtn() {
  if (!btnLoginTheme) return;
  const dark = isDarkMode();
  btnLoginTheme.innerHTML = dark
    ? `${ICONS.sun('w-4 h-4 text-amber-300')}<span>Mode Terang</span>`
    : `${ICONS.moon('w-4 h-4 text-emerald-700')}<span>Mode Gelap</span>`;
}

initTheme();
syncThemeBtn();

btnLoginTheme?.addEventListener('click', () => {
  toggleTheme();
  syncThemeBtn();
});

function showError(msg: string) {
  errorBox.textContent = msg;
  errorBox.classList.remove('hidden');
}

formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.classList.add('hidden');
  btnSubmit.disabled = true;
  btnSubmit.textContent = 'Memeriksa...';

  try {
    await apiPost('/api/auth/login', {
      username: usernameInput.value.trim(),
      password: passwordInput.value,
    });
    window.location.href = '/index.html';
  } catch (err) {
    showError(err instanceof Error ? err.message : 'Gagal masuk.');
    btnSubmit.disabled = false;
    btnSubmit.textContent = 'Masuk ke Aplikasi';
  }
});
