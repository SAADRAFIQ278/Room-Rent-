/**
 * RoomRent — Main Landing Page Controller
 * Premium Editorial Real Estate Edition
 *
 * Responsibilities:
 *   1. Initialize GSAP & ScrollTrigger animation systems
 *   2. Navbar smooth scroll, sticky transitions & ScrollTrigger active spy
 *   3. Mobile drawer accessible navigation & focus trap
 *   4. Smooth section navigation
 *   5. Initializing auth, saved rooms, listings, search, and room details
 */

import { initListingSection } from './listings-render.js';
import { initRoomDetail }     from './room-detail.js';
import { initSearch }         from './search-filter.js';
import { initSavedRooms }     from './saved-rooms.js';
import { initAuth }           from './auth.js';
import { initPublicTheme }    from './theme.js';
import {
  initGSAP,
  animateHeroEntrance,
  initNavbarAnimation,
  initScrollReveals,
  refreshScrollTrigger
} from './animations.js';

'use strict';

const qs  = (selector, root = document) => root.querySelector(selector);
const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];

/* ----------------------------------------------------------------
   1. MOBILE DRAWER
---------------------------------------------------------------- */
function initDrawer() {
  const toggle   = qs('#navToggle');
  const drawer   = qs('#mobileDrawer');
  const backdrop = qs('#drawerBackdrop');
  const closeBtn = qs('#drawerClose');

  if (!toggle || !drawer) return;

  const getFocusable = () =>
    qsa('a[href], button:not([disabled]), [tabindex="0"]', drawer);

  function openDrawer() {
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    toggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    setTimeout(() => closeBtn?.focus(), 50);
  }

  function closeDrawer() {
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    toggle.focus();
  }

  toggle.addEventListener('click', openDrawer);
  closeBtn?.addEventListener('click', closeDrawer);
  backdrop?.addEventListener('click', closeDrawer);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeDrawer();
  });

  qsa('.rr-drawer__link', drawer).forEach(l => l.addEventListener('click', closeDrawer));

  drawer.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusable = getFocusable();
    if (!focusable.length) return;
    const first = focusable[0];
    const last  = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
}

/* ----------------------------------------------------------------
   2. SMOOTH SCROLL FOR ANCHOR LINKS
---------------------------------------------------------------- */
function initSmoothScroll() {
  qsa('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href === '#' || href === '#!') return;
      const targetId = href.slice(1);
      if (!targetId) return;
      const target = document.getElementById(targetId);
      if (!target) return;

      e.preventDefault();
      const navH = qs('#rr-navbar')?.offsetHeight || 72;
      const top = target.getBoundingClientRect().top + window.scrollY - navH - 16;
      window.scrollTo({ top, behavior: 'smooth' });

      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  });
}

/* ----------------------------------------------------------------
   3. FOOTER YEAR
---------------------------------------------------------------- */
function setFooterYear() {
  const el = qs('#footerYear');
  if (el) el.textContent = new Date().getFullYear();
}

/* ----------------------------------------------------------------
   4. SKIP LINK FALLBACK
---------------------------------------------------------------- */
function injectSkipLink() {
  if (qs('.skip-link')) return;
  const skip = document.createElement('a');
  skip.href        = '#main-content';
  skip.className   = 'skip-link';
  skip.textContent = 'Skip to main content';
  document.body.insertBefore(skip, document.body.firstChild);
}

/* ----------------------------------------------------------------
   INITIALIZATION
---------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  window.__RR_MODULE_READY = true;
  injectSkipLink();
  setFooterYear();
  initPublicTheme();
  initDrawer();
  initSmoothScroll();

  // Core application services
  initAuth();
  initSavedRooms();
  initListingSection();
  initSearch();
  initRoomDetail();

  // GSAP animation system
  initGSAP();
  initNavbarAnimation();
  animateHeroEntrance();
  initScrollReveals();
  refreshScrollTrigger();
});
