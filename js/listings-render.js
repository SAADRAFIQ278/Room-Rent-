/**
 * RoomRent — Listing Card Renderer
 * Premium Editorial Real Estate Edition
 *
 * Exports:
 *   renderListings(listings, gridEl)  — render array into a grid element
 *   initListingSection()              — wire up filters + save buttons
 */

import { DEMO_LISTINGS, CITY_FILTERS, formatPKR, getListingRent, FALLBACK_IMAGE_DATA_URI } from './listings-data.js';
import { openDetail } from './room-detail.js';
import { isSaved, toggleSaved, syncAllSaveButtons } from './saved-rooms.js';
import { animateListingCards, refreshScrollTrigger } from './animations.js';
import { fetchApprovedListingsFromSupabase } from './supabase-data.js';

/* ----------------------------------------------------------------
   Utility
---------------------------------------------------------------- */
const qs  = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ----------------------------------------------------------------
   Availability badge configuration
---------------------------------------------------------------- */
const AVAILABILITY_CONFIG = {
  'available': { tagClass: 'tag-rr-green',   label: 'Available'   },
  'limited':   { tagClass: 'tag-rr-amber',   label: null          },
  'occupied':  { tagClass: 'tag-rr-neutral', label: 'Occupied'    },
};

function wireCardInteraction(card, id) {
  if (!card || !id || card.dataset.cardWired === 'true') return;
  card.dataset.cardWired = 'true';

  if (!card.hasAttribute('tabindex')) {
    card.setAttribute('tabindex', '0');
  }

  // Entire card (image, title, body) clickable to open room detail modal
  card.addEventListener('click', (e) => {
    if (e.target.closest('.listing-card__save')) return;
    e.preventDefault();
    openDetail(id);
  });

  // Keyboard activation when card itself has focus
  card.addEventListener('keydown', (e) => {
    if (e.target !== card) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openDetail(id);
    }
  });

  // Wire View Details button → modal explicitly
  card.querySelector('.listing-card__cta')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    openDetail(id);
  });
}

/* ----------------------------------------------------------------
   Build a single listing card DOM element
---------------------------------------------------------------- */
function buildCard(listing) {
  const {
    id, city, cityLabel, neighbourhood, universityNear, distanceKm,
    title, description, typeLabel,
    availability, availabilityLabel,
    facilities, lifestyle,
    imageUrl, imageAlt,
  } = listing;

  const rentAmount = getListingRent(listing);
  const formattedRent = formatPKR(rentAmount);

  const avail     = AVAILABILITY_CONFIG[availability] || AVAILABILITY_CONFIG['available'];
  const availText = avail.label ?? (availabilityLabel || 'Available');

  // Lifestyle tags
  const lifestyleTags = (lifestyle || []).map(tag => {
    const TAGS = {
      'quiet-hours': { icon: 'bi-moon-stars', text: 'Quiet hours'  },
      'non-smoker':  { icon: 'bi-wind',       text: 'Non-smoker'   },
    };
    const t = TAGS[tag];
    if (!t) return '';
    return `<span class="listing-card__lifestyle-tag">
      <i class="bi ${t.icon}" aria-hidden="true"></i>${t.text}
    </span>`;
  }).join('');

  // Facilities markup (top 3)
  const facilitiesHtml = (facilities || []).slice(0, 3).map(f =>
    `<span class="listing-card__facility">
       <i class="bi ${escHtml(f.icon)}" aria-hidden="true"></i>
       <span>${escHtml(f.label)}</span>
     </span>`
  ).join('');

  // Distance string
  const distStr = distanceKm
    ? `${distanceKm} km from ${universityNear}`
    : (universityNear ? `Near ${universityNear}` : cityLabel);

  const safeTitle = escHtml(title);
  const safeDesc = escHtml(description);
  const safeNeighbourhood = escHtml(neighbourhood);
  const safeCityLabel = escHtml(cityLabel);
  const safeTypeLabel = escHtml(typeLabel);
  const safeDistStr = escHtml(distStr);
  const safeImgUrl = escHtml(imageUrl || FALLBACK_IMAGE_DATA_URI);
  const safeImgAlt = escHtml(imageAlt || title);

  const savedNow  = isSaved(id);
  const saveLabel = savedNow ? 'Remove from saved' : 'Save this listing';
  const saveIcon  = savedNow ? 'bi-bookmark-fill'  : 'bi-bookmark';

  const article = document.createElement('article');
  article.className  = 'card-rr listing-card';
  article.dataset.city = city;
  article.dataset.id   = id;
  article.setAttribute('role', 'listitem');
  article.setAttribute('aria-label', `${title} — ${typeLabel} in ${neighbourhood}, ${cityLabel}`);

  article.innerHTML = `
    <div class="card-rr__image listing-card__image-wrap img-placeholder">
      <img
        src="${safeImgUrl}"
        alt="${safeImgAlt}"
        loading="lazy"
        decoding="async"
      />
      <div class="card-rr__image-overlay" aria-hidden="true"></div>
      <span class="card-rr__image-tag" aria-hidden="true">${safeTypeLabel}</span>
      <span class="card-rr__city-tag" aria-hidden="true">${safeCityLabel}</span>
    </div>

    <div class="card-rr__body listing-card__body">

      <div class="listing-card__topline">
        <span class="tag-rr ${avail.tagClass}" aria-label="Availability: ${escHtml(availText)}">
          <span class="tag-rr__dot" aria-hidden="true"></span>
          ${escHtml(availText)}
        </span>
        <button
          class="listing-card__save${savedNow ? ' is-saved' : ''}"
          aria-label="${saveLabel}"
          aria-pressed="${savedNow}"
          title="${saveLabel}"
          data-listing-id="${escHtml(id)}"
          type="button"
        >
          <i class="bi ${saveIcon}" aria-hidden="true"></i>
        </button>
      </div>

      <h3 class="card-rr__title listing-card__title">${safeTitle}</h3>

      <p class="listing-card__location">
        <i class="bi bi-geo-alt-fill" aria-hidden="true"></i>
        <span class="listing-card__neighbourhood">${safeNeighbourhood}, ${safeCityLabel}</span>
        <span class="listing-card__distance" aria-label="${safeDistStr}">&nbsp;·&nbsp;${safeDistStr}</span>
      </p>

      <p class="listing-card__description">${safeDesc}</p>

      <div class="listing-card__facilities" aria-label="Facilities">
        ${facilitiesHtml}
      </div>

      ${lifestyleTags
        ? `<div class="listing-card__lifestyle" aria-label="Lifestyle preferences">${lifestyleTags}</div>`
        : ''}

      <div class="listing-card__footer">
        <div class="listing-card__price-wrap">
          <span class="price-rr" aria-label="Rs. ${formattedRent} per month">
            <span class="price-rr__prefix" aria-hidden="true">Rs.</span>
            <span class="price-rr__amount" aria-hidden="true">${formattedRent}</span>
            <span class="price-rr__period" aria-hidden="true">/month</span>
          </span>
        </div>
        <button
          type="button"
          class="btn-rr btn-rr-secondary btn-rr-sm listing-card__cta"
          aria-label="View details for ${safeTitle}"
          data-detail-id="${escHtml(id)}"
        >
          <span>View Details</span>
          <i class="bi bi-arrow-right" aria-hidden="true"></i>
        </button>
      </div>

    </div>
  `;

  // Image load & graceful error fallback handling
  const img = article.querySelector('img');
  const wrap = article.querySelector('.img-placeholder');

  if (img && wrap) {
    if (img.complete && img.naturalWidth > 0) {
      wrap.classList.remove('img-placeholder');
    } else {
      img.addEventListener('load',  () => wrap.classList.remove('img-placeholder'), { once: true });
      img.addEventListener('error', () => {
        img.src = FALLBACK_IMAGE_DATA_URI;
        wrap.classList.remove('img-placeholder');
      }, { once: true });
    }
  }

  wireCardInteraction(article, id);

  return article;
}

/* ----------------------------------------------------------------
   Render listing array into a grid element
---------------------------------------------------------------- */
export function renderListings(listings, gridEl, animOptions = {}) {
  if (!gridEl) return;

  gridEl.innerHTML = '';

  if (!listings || listings.length === 0) {
    const isLiveDb = typeof window !== 'undefined' && Array.isArray(window.__RR_LIVE_LISTINGS__) && window.__RR_LIVE_LISTINGS__.length === 0;
    gridEl.innerHTML = isLiveDb
      ? `
      <div class="listing-empty-state" role="status">
        <div class="listing-empty-state__icon-wrap">
          <i class="bi bi-houses" aria-hidden="true"></i>
        </div>
        <h3 class="listing-empty-state__title">No approved accommodations published yet</h3>
        <p class="listing-empty-state__hint">Property owners can submit student rooms from the Host Dashboard, and approved listings appear here automatically.</p>
        <a href="auth.html#signup" class="btn-rr btn-rr-primary btn-rr-sm">
          <i class="bi bi-plus-circle" aria-hidden="true"></i> List a Property
        </a>
      </div>`
      : `
      <div class="listing-empty-state" role="status">
        <div class="listing-empty-state__icon-wrap">
          <i class="bi bi-funnel" aria-hidden="true"></i>
        </div>
        <h3 class="listing-empty-state__title">No accommodations match your criteria</h3>
        <p class="listing-empty-state__hint">Try broadening your budget, selecting another city, or resetting lifestyle filters.</p>
        <button type="button" class="btn-rr btn-rr-ghost btn-rr-sm" id="emptyResetFilters">
          <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> Reset Filters
        </button>
      </div>`;

    gridEl.querySelector('#emptyResetFilters')?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('rr:reset-filters'));
    });
    refreshScrollTrigger();
    return;
  }

  const fragment = document.createDocumentFragment();
  listings.forEach(listing => fragment.appendChild(buildCard(listing)));
  gridEl.appendChild(fragment);

  // Stagger animate cards with GSAP
  animateListingCards(gridEl, animOptions);

  // Wire save buttons on every fresh render
  initSaveButtons(gridEl);
}

/* ----------------------------------------------------------------
   Build filter chip bar from CITY_FILTERS data
---------------------------------------------------------------- */
function buildFilterChips(containerEl) {
  if (!containerEl) return;
  containerEl.innerHTML = '';

  CITY_FILTERS.forEach((city, i) => {
    const btn = document.createElement('button');
    btn.type            = 'button';
    btn.className       = 'filter-chip' + (i === 0 ? ' is-active' : '');
    btn.dataset.filter  = city.value || city.slug;
    btn.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    btn.innerHTML       = `<span>${city.label}</span>`;
    containerEl.appendChild(btn);
  });
}

/* ----------------------------------------------------------------
   Wire card click to open details modal (supports pre-rendered DOM)
---------------------------------------------------------------- */
export function initCardClicks(rootEl = document) {
  qsa('.listing-card', rootEl).forEach(card => {
    const id = card.dataset.id;
    wireCardInteraction(card, id);
  });
}

/* ----------------------------------------------------------------
   Wire save/bookmark buttons — delegates state to saved-rooms.js
---------------------------------------------------------------- */
export function initSaveButtons(rootEl = document) {
  qsa('.listing-card__save', rootEl).forEach(btn => {
    const fresh = btn.cloneNode(true);
    btn.replaceWith(fresh);
  });

  qsa('.listing-card__save', rootEl).forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = btn.dataset.listingId;
      if (!id) return;

      const nowSaved = toggleSaved(id);
      btn.setAttribute('aria-pressed', String(nowSaved));
      btn.classList.toggle('is-saved', nowSaved);

      const icon = btn.querySelector('i');
      if (icon) {
        icon.className = nowSaved ? 'bi bi-bookmark-fill' : 'bi bi-bookmark';
      }
      const label = nowSaved ? 'Remove from saved' : 'Save this listing';
      btn.setAttribute('aria-label', label);
      btn.title = label;
    });
  });
}

/* ----------------------------------------------------------------
   Section Initializer
---------------------------------------------------------------- */
export function initListingSection() {
  const chipsEl = qs('#filterChips');
  if (chipsEl && !chipsEl.children.length) buildFilterChips(chipsEl);

  const gridEl = qs('#listingGrid');
  if (!gridEl) return;

  fetchApprovedListingsFromSupabase().then((liveListings) => {
    if (Array.isArray(liveListings)) {
      if (typeof window !== 'undefined') window.__RR_LIVE_LISTINGS__ = liveListings;
      renderListings(liveListings, gridEl, { animate: liveListings.length > 0 });
      const countEl = qs('#resultsCount');
      if (countEl) {
        countEl.textContent = liveListings.length === 0
          ? '0 rooms available'
          : `${liveListings.length} room${liveListings.length !== 1 ? 's' : ''} available`;
      }
      const statCountEl = qs('#statsListingCount');
      if (statCountEl) statCountEl.textContent = String(liveListings.length);
      window.dispatchEvent(new CustomEvent('rr:listings-loaded', { detail: { listings: liveListings } }));
      return;
    }

    // Fallback when Supabase is unconfigured/offline
    if (typeof window !== 'undefined') window.__RR_LIVE_LISTINGS__ = [];
    renderListings([], gridEl);
    window.dispatchEvent(new CustomEvent('rr:listings-loaded', { detail: { listings: [] } }));
  }).catch(() => {
    if (typeof window !== 'undefined') window.__RR_LIVE_LISTINGS__ = [];
    if (!gridEl.children.length) renderListings([], gridEl);
    window.dispatchEvent(new CustomEvent('rr:listings-loaded', { detail: { listings: [] } }));
  });
}
