/**
 * RoomRent — GSAP & ScrollTrigger Animation Engine
 * Premium Cinematic Editorial Real Estate Edition
 *
 * Implements:
 * 1. Hero entrance timeline:
 *    - Image reveal with scale and smooth clip reveal
 *    - Headline word-by-word staggered reveal (SplitText effect without commercial plugin)
 *    - Supporting text & integrated search console entrance
 *    - Subtle image parallax on scroll (scrubbed ScrollTrigger)
 * 2. Sticky navbar & ScrollTrigger storytelling:
 *    - Navbar elevation & blur on scroll
 *    - Real-time ScrollTrigger section spy (#main-content, #featured, #how-it-works)
 * 3. ScrollTrigger editorial reveals:
 *    - Section headers, stats strip, filter chips, How It Works steps, CTA band
 * 4. Property photography & listing card reveals:
 *    - Staggered card entrance on load and filtering
 *    - Viewport reveals for cards below the fold
 * 5. Modal dialog entrance & exit transitions
 * 6. Full prefers-reduced-motion accessibility support
 */

'use strict';

let gsapRef = null;
let scrollTriggerRef = null;
let isInitialized = false;

/**
 * Check if the user prefers reduced motion
 * @returns {boolean}
 */
export function isReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Safely initialize GSAP and register ScrollTrigger plugin
 */
export function initGSAP() {
  if (isInitialized && gsapRef && scrollTriggerRef) return true;

  if (typeof window !== 'undefined' && window.gsap) {
    gsapRef = window.gsap;
    gsapRef.defaults({ overwrite: 'auto' });
    if (window.ScrollTrigger) {
      scrollTriggerRef = window.ScrollTrigger;
      gsapRef.registerPlugin(scrollTriggerRef);
      scrollTriggerRef.config({ ignoreMobileResize: true });
    }
    isInitialized = true;
    return true;
  }
  return false;
}

/**
 * Hero Section Entrance Animation Timeline
 */
export function animateHeroEntrance() {
  if (!initGSAP() || isReducedMotion()) {
    // Accessibility: make everything immediately visible
    document.querySelectorAll('.hero-overline, .hero-headline, .hero-word-reveal, .hero-subtext, .search-panel, .hero-feature-meta, .hero-scroll-hint')
      .forEach(el => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
    return;
  }

  const tl = gsapRef.timeline({
    defaults: { ease: 'power3.out', clearProps: 'transform' }
  });

  // Gentle scroll parallax only on desktop viewports (avoids mobile scroll jank & layout jumps)
  const bgImg = document.querySelector('.hero-bg__img');
  if (bgImg && scrollTriggerRef && window.innerWidth >= 992) {
    gsapRef.to(bgImg, {
      yPercent: 10,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero-section',
        start: 'top top',
        end: 'bottom top',
        scrub: true
      }
    });
  }

  // 1. Overline entrance (no initial artificial delay)
  tl.fromTo('.hero-overline',
    { opacity: 0, y: 12 },
    { opacity: 1, y: 0, duration: 0.35 }
  );

  // 2. Headline word/line reveals
  const wordReveals = document.querySelectorAll('.hero-word-reveal');
  if (wordReveals.length > 0) {
    tl.fromTo(wordReveals,
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.42, stagger: 0.06, ease: 'power3.out' },
      '-=0.22'
    );
  } else {
    tl.fromTo('.hero-headline',
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.42 },
      '-=0.22'
    );
  }

  // 3. Subtext entrance
  tl.fromTo('.hero-subtext',
    { opacity: 0, y: 14 },
    { opacity: 1, y: 0, duration: 0.36 },
    '-=0.28'
  );

  // 4. Integrated Search Suite entrance
  tl.fromTo('.search-panel',
    { opacity: 0, y: 16 },
    { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' },
    '-=0.24'
  );

  // 5. Featured photo badge / credit meta
  tl.fromTo('.hero-feature-meta',
    { opacity: 0, y: 10 },
    { opacity: 1, y: 0, duration: 0.3 },
    '-=0.2'
  );

  // 6. Scroll indicator
  tl.fromTo('.hero-scroll-hint',
    { opacity: 0, y: -6 },
    { opacity: 0.85, y: 0, duration: 0.3 },
    '-=0.2'
  );

  return tl;
}

/**
 * Sticky Navbar Elevation & ScrollTrigger Active Section Spy
 */
export function initNavbarAnimation() {
  const navbar = document.querySelector('#rr-navbar');
  if (!navbar) return;

  // Header background on scroll
  function updateNavScrolled() {
    if (window.scrollY > 24) {
      navbar.classList.add('is-scrolled');
    } else {
      navbar.classList.remove('is-scrolled');
    }
  }

  window.addEventListener('scroll', updateNavScrolled, { passive: true });
  window.addEventListener('resize', updateNavScrolled, { passive: true });
  updateNavScrolled();

  if (!initGSAP() || !scrollTriggerRef) return;

  // Active section tracking with ScrollTrigger
  const sections = [
    { id: 'main-content', href: '#' },
    { id: 'featured', href: '#featured' },
    { id: 'how-it-works', href: '#how-it-works' },
  ];

  const navLinks = document.querySelectorAll('.rr-nav-link');
  const drawerLinks = document.querySelectorAll('.rr-drawer__link');

  function setActive(targetHref) {
    navLinks.forEach(link => {
      const active = link.getAttribute('href') === targetHref;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    drawerLinks.forEach(link => {
      const active = link.getAttribute('href') === targetHref;
      link.classList.toggle('is-active', active);
    });
  }

  sections.forEach(({ id, href }) => {
    const el = document.getElementById(id);
    if (!el) return;

    scrollTriggerRef.create({
      trigger: el,
      start: 'top 45%',
      end: 'bottom 45%',
      onEnter: () => setActive(href),
      onEnterBack: () => setActive(href),
    });
  });
}

/**
 * ScrollTrigger reveals for editorial sections
 */
export function initScrollReveals() {
  if (!initGSAP() || !scrollTriggerRef || isReducedMotion()) {
    document.querySelectorAll('.section-header, .stats-strip__item, .hiw-step, .cta-band, .filter-chips')
      .forEach(el => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
    return;
  }

  // Section headers
  document.querySelectorAll('.section-header').forEach(header => {
    gsapRef.fromTo(header,
      { opacity: 0, y: 16 },
      {
        opacity: 1,
        y: 0,
        duration: 0.4,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: header,
          start: 'top 92%',
          once: true,
        }
      }
    );
  });

  // Stats strip items
  const statsList = document.querySelector('.stats-strip__list');
  if (statsList) {
    const items = statsList.querySelectorAll('.stats-strip__item');
    gsapRef.fromTo(items,
      { opacity: 0, y: 14 },
      {
        opacity: 1,
        y: 0,
        duration: 0.36,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: statsList,
          start: 'top 92%',
          once: true,
        }
      }
    );
  }

  // Filter chips bar
  const filterChips = document.querySelector('#filterChips');
  if (filterChips) {
    gsapRef.fromTo(filterChips,
      { opacity: 0, y: 12 },
      {
        opacity: 1,
        y: 0,
        duration: 0.34,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: filterChips,
          start: 'top 92%',
          once: true,
        }
      }
    );
  }

  // How It Works numbered steps
  const steps = document.querySelectorAll('.hiw-step');
  if (steps.length > 0) {
    gsapRef.fromTo(steps,
      { opacity: 0, y: 18 },
      {
        opacity: 1,
        y: 0,
        duration: 0.42,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '.hiw-steps',
          start: 'top 90%',
          once: true,
        }
      }
    );
  }

  // CTA Band
  const ctaBand = document.querySelector('.cta-band');
  if (ctaBand) {
    gsapRef.fromTo(ctaBand,
      { opacity: 0, y: 18 },
      {
        opacity: 1,
        y: 0,
        duration: 0.42,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: ctaBand,
          start: 'top 92%',
          once: true,
        }
      }
    );
  }
}

/**
 * Animate property listing cards on injection or filtering
 * @param {HTMLElement} gridEl
 * @param {object} [options]
 * @param {boolean} [options.immediate=false]
 */
export function animateListingCards(gridEl, { immediate = false } = {}) {
  if (!gridEl) return;
  const cards = gridEl.querySelectorAll('.listing-card');
  if (!cards.length) return;

  if (!initGSAP() || isReducedMotion()) {
    cards.forEach(c => {
      c.style.opacity = '1';
      c.style.transform = 'none';
      c.classList.add('is-visible');
    });
    return;
  }

  // Clear any existing tweens or ScrollTriggers on this grid to prevent conflicts
  gsapRef.killTweensOf(cards);
  if (scrollTriggerRef) {
    scrollTriggerRef.getAll().forEach(st => {
      if (st.trigger === gridEl) st.kill();
    });
  }

  const rect = gridEl.getBoundingClientRect();
  const isInViewport = rect.top < (window.innerHeight || document.documentElement.clientHeight) && rect.bottom > 0;

  if (!immediate && !isInViewport && scrollTriggerRef) {
    // ScrollTrigger entrance: animate cleanly and clear inline transform so CSS hover transitions remain crisp
    gsapRef.fromTo(cards,
      { opacity: 0, y: 16 },
      {
        opacity: 1,
        y: 0,
        duration: 0.36,
        stagger: { each: 0.04, from: 'start' },
        ease: 'power2.out',
        clearProps: 'transform',
        onComplete: () => {
          cards.forEach(c => c.classList.add('is-visible'));
        },
        scrollTrigger: {
          trigger: gridEl,
          start: 'top 92%',
          once: true
        }
      }
    );
  } else {
    // Immediate batch animate (e.g. user clicked Explore or changed a filter/sort)
    gsapRef.fromTo(cards,
      { opacity: 0, y: 12 },
      {
        opacity: 1,
        y: 0,
        duration: 0.32,
        stagger: { each: 0.03, from: 'start' },
        ease: 'power2.out',
        clearProps: 'transform',
        onComplete: () => {
          cards.forEach(c => c.classList.add('is-visible'));
        }
      }
    );
  }
}

/**
 * Animate Modal Dialog opening
 * @param {HTMLElement} modalEl
 * @param {HTMLElement} containerEl
 */
export function animateModalOpen(modalEl, containerEl) {
  if (!modalEl || !containerEl) return;

  modalEl.hidden = false;
  modalEl.setAttribute('aria-hidden', 'false');

  if (!initGSAP() || isReducedMotion()) {
    modalEl.style.opacity = '1';
    containerEl.style.opacity = '1';
    containerEl.style.transform = 'none';
    return;
  }

  const backdrop = modalEl.querySelector('.rd-modal__backdrop') || modalEl;
  gsapRef.killTweensOf([backdrop, containerEl]);

  gsapRef.fromTo(backdrop,
    { opacity: 0 },
    { opacity: 1, duration: 0.22, ease: 'power2.out' }
  );

  gsapRef.fromTo(containerEl,
    { opacity: 0, y: 18, scale: 0.98 },
    { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: 'power3.out', clearProps: 'transform' }
  );
}

/**
 * Animate Modal Dialog closing
 * @param {HTMLElement} modalEl
 * @param {HTMLElement} containerEl
 * @param {Function} onComplete
 */
export function animateModalClose(modalEl, containerEl, onComplete) {
  if (!modalEl || !containerEl) {
    if (onComplete) onComplete();
    return;
  }

  if (!initGSAP() || isReducedMotion()) {
    modalEl.hidden = true;
    modalEl.setAttribute('aria-hidden', 'true');
    if (onComplete) onComplete();
    return;
  }

  const backdrop = modalEl.querySelector('.rd-modal__backdrop') || modalEl;
  gsapRef.killTweensOf([backdrop, containerEl]);

  gsapRef.to(containerEl, {
    opacity: 0,
    y: 12,
    scale: 0.985,
    duration: 0.18,
    ease: 'power2.in',
  });

  gsapRef.to(backdrop, {
    opacity: 0,
    duration: 0.2,
    ease: 'power2.in',
    onComplete: () => {
      modalEl.hidden = true;
      modalEl.setAttribute('aria-hidden', 'true');
      if (onComplete) onComplete();
    }
  });
}

/**
 * Refresh ScrollTrigger safely after DOM content updates
 */
let refreshTimeout = null;
export function refreshScrollTrigger() {
  if (!scrollTriggerRef) return;
  if (refreshTimeout) clearTimeout(refreshTimeout);
  refreshTimeout = setTimeout(() => {
    try {
      scrollTriggerRef.refresh();
    } catch {
      // Degrade silently if DOM is mid-transition
    }
  }, 100);
}
