/**
 * RoomRent — Public Website Light/Dark Theme Controller
 * Persists selected theme in localStorage across refreshes and page navigation.
 */

const THEME_KEY = 'rr_theme_v1';
const DASH_THEME_KEY = 'rr_dash_theme_v1';

export function getStoredPublicTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY) || localStorage.getItem(DASH_THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyPublicTheme(theme) {
  const resolved = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', resolved);
  if (document.body) {
    document.body.setAttribute('data-theme', resolved);
  }

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    const isDark = resolved === 'dark';
    btn.setAttribute('aria-pressed', String(isDark));
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');

    const icon = btn.querySelector('i');
    if (icon) {
      icon.className = isDark ? 'bi bi-sun-fill' : 'bi bi-moon-stars';
    }
    const label = btn.querySelector('.rr-theme-btn__label');
    if (label) {
      label.textContent = isDark ? 'Light' : 'Dark';
    }
  });

  return resolved;
}

export function savePublicTheme(theme) {
  const resolved = theme === 'dark' ? 'dark' : 'light';
  try {
    localStorage.setItem(THEME_KEY, resolved);
    localStorage.setItem(DASH_THEME_KEY, resolved);
  } catch {
    /* ignore storage errors */
  }
  return resolved;
}

export function initPublicTheme() {
  const current = applyPublicTheme(getStoredPublicTheme());

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    if (btn.dataset.themeBound === '1') return;
    btn.dataset.themeBound = '1';
    btn.addEventListener('click', () => {
      const nowDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const next = nowDark ? 'light' : 'dark';
      savePublicTheme(next);
      applyPublicTheme(next);
    });
  });

  return current;
}
