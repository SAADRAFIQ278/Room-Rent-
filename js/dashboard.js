/**
 * RoomRent — Dashboard Shared Controller
 * Phase 9 · Used by dashboard.html (buyer) and seller.html
 *
 * Responsibilities:
 *   - Auth guard (redirect to auth.html if not logged in)
 *   - Render shared navbar + mobile drawer
 *   - Mode switcher (Buyer / Seller)
 *   - Sidebar nav active state
 *   - Mobile sidebar open/close
 *   - Profile summary in sidebar
 *   - Footer year
 */

import { getUser, logout, requireRouteAuth, getHomeRouteForRole } from './auth.js';
import { getProfile, getMode, setMode } from './profile-store.js';

'use strict';

window.__RR_DASH_READY = true;

const qs  = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ----------------------------------------------------------------
   Strict Route Authentication & Role Authorization
---------------------------------------------------------------- */
function getAllowedRolesForCurrentPage() {
  const path = window.location.pathname.toLowerCase();
  if (path.endsWith('/seller.html') || path.endsWith('seller.html')) return ['host', 'admin'];
  if (path.endsWith('/dashboard.html') || path.endsWith('dashboard.html')) return ['student', 'admin'];
  return ['student', 'host', 'admin'];
}

let routeAuthPromise = requireRouteAuth(getAllowedRolesForCurrentPage()).then((user) => {
  if (user) {
    renderSidebarProfile();
  }
  return user;
}).catch(() => null);

/* ----------------------------------------------------------------
   Profile summary in sidebar header
---------------------------------------------------------------- */
export function renderSidebarProfile() {
  const profile = getProfile();
  const nameEl  = qs('#sidebarProfileName');
  const emailEl = qs('#sidebarProfileEmail');
  const avatarEl= qs('#sidebarProfileAvatar');

  if (nameEl)   nameEl.textContent  = profile.name  || 'My Account';
  if (emailEl)  emailEl.textContent = profile.email || '';
  if (avatarEl) avatarEl.textContent = profile.avatarInitials || '?';
}

/* ----------------------------------------------------------------
   Mode switcher
---------------------------------------------------------------- */
export function initModeSwitcher() {
  const path       = window.location.pathname.toLowerCase();
  const isSellerPg = path.endsWith('/seller.html') || path.endsWith('seller.html');
  const isBuyerPg  = path.endsWith('/dashboard.html') || path.endsWith('dashboard.html');
  const pageMode   = isSellerPg ? 'seller' : (isBuyerPg ? 'buyer' : getMode());

  // Sync persisted mode with the active dashboard page
  if (isSellerPg || isBuyerPg) {
    setMode(pageMode);
  }

  const btns      = qsa('[data-mode-btn]');
  const indicator = qs('#modeIndicator');

  function applyMode(m) {
    btns.forEach(btn => {
      const active = btn.dataset.modeBtn === m;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (indicator) {
      indicator.className = `mode-indicator mode-indicator--${m}`;
      indicator.textContent = m === 'buyer' ? 'Student Mode' : 'Host Mode';
    }

    // Update body classes for CSS scoping
    document.body.classList.toggle('mode-buyer',  m === 'buyer');
    document.body.classList.toggle('dash-buyer',  m === 'buyer');
    document.body.classList.toggle('mode-seller', m === 'seller');
    document.body.classList.toggle('dash-seller', m === 'seller');
  }

  applyMode(pageMode);

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      const user = getUser();
      const newMode = btn.dataset.modeBtn === 'seller' ? 'seller' : 'buyer';
      const role = user?.role || 'student';

      if (newMode === 'seller' && role !== 'host' && role !== 'admin') {
        alert('Host Management Portal requires a Property Owner account.');
        return;
      }
      if (newMode === 'buyer' && role === 'host') {
        alert('You are signed in with a Property Owner account.');
        return;
      }

      setMode(newMode);
      applyMode(newMode);

      if (newMode === 'buyer' && !isBuyerPg) {
        window.location.href = 'dashboard.html';
      } else if (newMode === 'seller' && !isSellerPg) {
        window.location.href = 'seller.html';
      }
    });
  });

  // Listen for cross-tab mode changes
  window.addEventListener('rr:modechange', (e) => applyMode(e.detail.mode));
}

/* ----------------------------------------------------------------
   Sidebar nav — mark active item based on current page
---------------------------------------------------------------- */
export function initSidebarNav() {
  const path  = window.location.pathname;
  const items = qsa('.dash-nav__item[href]');

  items.forEach(item => {
    const href = item.getAttribute('href') || '';
    const isActive =
      (href === 'dashboard.html' && path.includes('dashboard')) ||
      (href === 'seller.html'    && path.includes('seller'))    ||
      (href === 'profile.html'   && path.includes('profile'))   ||
      (href !== 'dashboard.html' && href !== 'seller.html' && href !== 'profile.html' && path.endsWith(href));

    item.classList.toggle('is-active', isActive);
    if (isActive) item.setAttribute('aria-current', 'page');
  });
}

/* ----------------------------------------------------------------
   Mobile sidebar toggle
---------------------------------------------------------------- */
export function initMobileSidebar() {
  const toggleBtn = qs('#dashSidebarToggle');
  const closeBtn  = qs('#dashSidebarClose');
  const sidebar   = qs('#dashSidebar');
  const overlay   = qs('#dashOverlay');

  if (!toggleBtn || !sidebar) return;

  function openSidebar() {
    sidebar.classList.add('is-open');
    if (overlay) { overlay.classList.add('is-visible'); overlay.hidden = false; }
    toggleBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeSidebar() {
    sidebar.classList.remove('is-open');
    if (overlay) { overlay.classList.remove('is-visible'); setTimeout(() => { overlay.hidden = true; }, 350); }
    toggleBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  toggleBtn.addEventListener('click', () => {
    sidebar.classList.contains('is-open') ? closeSidebar() : openSidebar();
  });

  closeBtn?.addEventListener('click', closeSidebar);
  overlay?.addEventListener('click', closeSidebar);

  // Close drawer when navigating on mobile
  qsa('.dash-nav__item', sidebar).forEach(link => {
    link.addEventListener('click', () => {
      if (window.innerWidth <= 991 && sidebar.classList.contains('is-open')) {
        closeSidebar();
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebar.classList.contains('is-open')) closeSidebar();
  });
}

/* ----------------------------------------------------------------
   Logout wire-up
---------------------------------------------------------------- */
export function initDashLogout() {
  qsa('[data-action="logout"]').forEach(btn => {
    btn.addEventListener('click', logout);
  });
}

/* ----------------------------------------------------------------
   Footer year
---------------------------------------------------------------- */
export function setFooterYear() {
  const el = qs('#dashFooterYear');
  if (el) el.textContent = new Date().getFullYear();
}

/* ----------------------------------------------------------------
   Theme Toggle (Light / Dark) — persisted in localStorage
---------------------------------------------------------------- */
const THEME_KEY = 'rr_dash_theme_v1';

export function initThemeToggle() {
  const btn = qs('#dashThemeToggle');

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.body.setAttribute('data-theme', isDark ? 'dark' : 'light');
    if (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      btn.innerHTML = isDark
        ? '<i class="bi bi-sun-fill" aria-hidden="true"></i><span class="dash-theme-btn__label">Light</span>'
        : '<i class="bi bi-moon-stars" aria-hidden="true"></i><span class="dash-theme-btn__label">Dark</span>';
    }
  }

  let initial = 'light';
  try {
    if ((localStorage.getItem(THEME_KEY) || localStorage.getItem('rr_theme_v1')) === 'dark') initial = 'dark';
  } catch { /* ignore */ }
  applyTheme(initial);

  btn?.addEventListener('click', () => {
    const isCurrentlyDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const next = isCurrentlyDark ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_KEY, next);
      localStorage.setItem('rr_theme_v1', next);
    } catch { /* ignore */ }
    applyTheme(next);
  });
}

/* ----------------------------------------------------------------
   Master init — call from each dashboard page
---------------------------------------------------------------- */
export function initDashboard() {
  initThemeToggle();
  renderSidebarProfile();
  initModeSwitcher();
  initSidebarNav();
  initMobileSidebar();
  initDashLogout();
  setFooterYear();
  return routeAuthPromise;
}
