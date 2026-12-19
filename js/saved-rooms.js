/**
 * RoomRent — Saved Rooms Store & UI
 * Premium Editorial Real Estate Edition
 *
 * Single source of truth for bookmarked listing IDs.
 * Uses localStorage for persistence across refreshes.
 */

import { DEMO_LISTINGS, formatPKR, getListingRent, FALLBACK_IMAGE_DATA_URI } from './listings-data.js';
import { openDetail }     from './room-detail.js';
import { refreshScrollTrigger } from './animations.js';
import { fetchSavedRoomIdsFromSupabase, syncSavedRoomToSupabase, isUuid } from './supabase-data.js';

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

const LS_KEY = 'rr_saved_ids_v1';

function lsRead() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function lsWrite(ids) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify([...ids]));
  } catch {
    /* Degrade silently */
  }
}

function getKnownListings() {
  return (typeof window !== 'undefined' && Array.isArray(window.__RR_LIVE_LISTINGS__))
    ? window.__RR_LIVE_LISTINGS__
    : [];
}

let savedIds = new Set(lsRead().filter(id => isUuid(id)));

export function getSavedIds() { return new Set(savedIds); }

export function isSaved(id) { return savedIds.has(id); }

export function toggleSaved(id) {
  let nowSaved;
  if (savedIds.has(id)) {
    savedIds.delete(id);
    nowSaved = false;
  } else {
    savedIds.add(id);
    nowSaved = true;
  }
  lsWrite(savedIds);
  syncAllSaveButtons();
  updateCountBadge();
  renderSavedPanel();
  syncSavedRoomToSupabase(id, nowSaved).catch(() => {});
  return nowSaved;
}

export function syncAllSaveButtons() {
  qsa('[data-listing-id]').forEach(btn => {
    const id    = btn.dataset.listingId;
    const saved = savedIds.has(id);
    const icon  = btn.querySelector('i');

    btn.setAttribute('aria-pressed', String(saved));
    btn.classList.toggle('is-saved', saved);

    if (icon) {
      icon.className = saved ? 'bi bi-bookmark-fill' : 'bi bi-bookmark';
    }
    const label = saved ? 'Remove from saved' : 'Save this listing';
    btn.setAttribute('aria-label', label);
    btn.title = label;
  });
}

function updateCountBadge() {
  const count = savedIds.size;

  qsa('.saved-count-badge').forEach(badge => {
    badge.textContent = String(count);
    badge.hidden      = count === 0;
    badge.setAttribute('aria-label', `${count} saved room${count !== 1 ? 's' : ''}`);

    badge.classList.remove('bump');
    void badge.offsetWidth;
    if (count > 0) badge.classList.add('bump');
    badge.addEventListener('animationend', () => badge.classList.remove('bump'), { once: true });
  });
}

function buildSavedCard(listing) {
  const {
    id, title, typeLabel, cityLabel, neighbourhood,
    imageUrl, imageAlt,
  } = listing;

  const rentAmount = getListingRent(listing);
  const formattedRent = formatPKR(rentAmount);

  const card = document.createElement('article');
  card.className = 'saved-card';
  card.dataset.id = id;
  card.setAttribute('role', 'listitem');
  card.setAttribute('aria-label', `${title} — ${typeLabel} in ${neighbourhood}, ${cityLabel}`);

  const safeTitle = escHtml(title);
  const safeType = escHtml(typeLabel);
  const safeCity = escHtml(cityLabel);
  const safeArea = escHtml(neighbourhood);
  const safeImgUrl = escHtml(imageUrl || FALLBACK_IMAGE_DATA_URI);
  const safeImgAlt = escHtml(imageAlt || title);
  const safeId = escHtml(id);

  card.innerHTML = `
    <div class="saved-card__image img-placeholder">
      <img
        src="${safeImgUrl}"
        alt="${safeImgAlt}"
        loading="lazy"
        decoding="async"
      />
    </div>
    <div class="saved-card__body">
      <div class="saved-card__meta">
        <span class="tag-rr tag-rr-neutral saved-card__type">${safeType}</span>
        <span class="saved-card__city">${safeCity}</span>
      </div>
      <h3 class="saved-card__title">${safeTitle}</h3>
      <p class="saved-card__location">
        <i class="bi bi-geo-alt-fill" aria-hidden="true"></i>
        ${safeArea}, ${safeCity}
      </p>
      <div class="saved-card__price">
        <span class="price-rr" aria-label="Rs. ${formattedRent} per month">
          <span class="price-rr__prefix" aria-hidden="true">Rs.</span>
          <span class="price-rr__amount" aria-hidden="true">${formattedRent}</span>
          <span class="price-rr__period" aria-hidden="true">/month</span>
        </span>
      </div>
      <div class="saved-card__actions">
        <button
          type="button"
          class="btn-rr btn-rr-secondary btn-rr-sm saved-card__view"
          aria-label="View details for ${safeTitle}"
          data-detail-id="${safeId}"
        >
          <i class="bi bi-eye" aria-hidden="true"></i> View Details
        </button>
        <button
          type="button"
          class="saved-card__remove"
          aria-label="Remove ${safeTitle} from saved rooms"
          data-listing-id="${safeId}"
          title="Remove from saved"
        >
          <i class="bi bi-bookmark-fill" aria-hidden="true"></i>
          <span>Remove</span>
        </button>
      </div>
    </div>
  `;

  // Remove shimmer / image fallback
  const img  = card.querySelector('img');
  const wrap = card.querySelector('.img-placeholder');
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

  // Entire saved card (image, title, body) opens room detail modal
  card.addEventListener('click', (e) => {
    if (e.target.closest('.saved-card__remove')) return;
    e.preventDefault();
    openDetail(id);
  });

  // View details
  card.querySelector('.saved-card__view')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    openDetail(id);
  });

  // Remove from saved
  card.querySelector('.saved-card__remove')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleSaved(id);
  });

  return card;
}

export function renderSavedPanel() {
  const panel = qs('#savedRoomsPanel');
  if (!panel) return;

  const grid    = qs('#savedRoomsGrid', panel);
  const emptyEl = qs('#savedRoomsEmpty', panel);
  if (!grid || !emptyEl) return;

  const saved = getKnownListings().filter(l => savedIds.has(l.id));

  if (saved.length === 0) {
    grid.innerHTML    = '';
    grid.hidden       = true;
    emptyEl.hidden    = false;
    refreshScrollTrigger();
    return;
  }

  emptyEl.hidden = true;
  grid.hidden    = false;
  grid.innerHTML = '';

  const frag = document.createDocumentFragment();
  saved.forEach(listing => frag.appendChild(buildSavedCard(listing)));
  grid.appendChild(frag);
  refreshScrollTrigger();
}

export function showSavedPanel() {
  const panel = qs('#savedRoomsPanel');
  if (!panel) return;

  panel.hidden = false;
  panel.setAttribute('aria-hidden', 'false');
  renderSavedPanel();

  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Update nav link active state
  qsa('.rr-nav-link--saved').forEach(el => el.classList.add('is-active'));
}

export function hideSavedPanel() {
  const panel = qs('#savedRoomsPanel');
  if (!panel) return;

  panel.hidden = true;
  panel.setAttribute('aria-hidden', 'true');
  qsa('.rr-nav-link--saved').forEach(el => el.classList.remove('is-active'));
  refreshScrollTrigger();
}

export function initSavedRooms() {
  updateCountBadge();
  renderSavedPanel();

  window.addEventListener('rr:listings-loaded', () => {
    syncAllSaveButtons();
    updateCountBadge();
    renderSavedPanel();
  });

  fetchSavedRoomIdsFromSupabase().then((remoteIds) => {
    if (!Array.isArray(remoteIds)) return;
    remoteIds.forEach((id) => savedIds.add(id));
    lsWrite(savedIds);
    syncAllSaveButtons();
    updateCountBadge();
    renderSavedPanel();
  }).catch(() => {});

  // Wire show saved triggers (nav link, drawer link, user menu)
  qsa('[data-action="show-saved"]').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      showSavedPanel();
    });
  });

  // Close button inside the panel
  qs('#savedRoomsClose')?.addEventListener('click', () => {
    hideSavedPanel();
  });
}
