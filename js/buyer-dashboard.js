/**
 * RoomRent — Buyer Dashboard Controller
 * Premium Editorial Real Estate Edition
 *
 * Populates:
 *   - Buyer welcome greeting
 *   - Saved rooms count & interactive mini-list
 *   - Recently viewed count & history list
 *   - GSAP dashboard entrance animation
 */

import { initDashboard } from './dashboard.js';
import { getProfile } from './profile-store.js';
import { getSavedIds } from './saved-rooms.js';
import { getRecentlyViewed } from './profile-store.js';
import { DEMO_LISTINGS, formatPKR, getListingRent, FALLBACK_IMAGE_DATA_URI } from './listings-data.js';
import { fetchStudentInquiriesFromSupabase } from './supabase-data.js';

'use strict';

const qs  = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

function initBuyerContent() {
  const profile = getProfile();
  const firstName = profile.name ? profile.name.split(' ')[0] : 'Student';

  // Greeting
  const welcomeTitle = qs('#dashWelcomeTitle');
  if (welcomeTitle) {
    welcomeTitle.textContent = `Good to see you, ${firstName}`;
  }

  // Saved rooms
  const savedIds = getSavedIds();
  const statSaved = qs('#statSaved');
  if (statSaved) {
    statSaved.textContent = String(savedIds.size);
  }

  const savedMiniList = qs('#savedMiniList');
  if (savedMiniList) {
    const savedListings = DEMO_LISTINGS.filter(l => savedIds.has(l.id));

    if (savedListings.length === 0) {
      savedMiniList.innerHTML = `
        <div class="dash-empty">
          <i class="bi bi-bookmark" aria-hidden="true"></i>
          <p class="dash-empty__title">No saved accommodations yet</p>
          <p class="dash-empty__text">Explore campus rooms, hostels, and flats to build your shortlist.</p>
          <a href="index.html#featured" class="btn-rr btn-rr-primary btn-rr-sm" style="margin-top:var(--space-2)">
            <i class="bi bi-compass" aria-hidden="true"></i> Browse Rooms
          </a>
        </div>
      `;
    } else {
      savedMiniList.className = 'saved-mini-list';
      savedMiniList.innerHTML = savedListings.map(listing => {
        const rent = getListingRent(listing);
        return `
          <div class="saved-mini-item">
            <img
              src="${listing.imageUrl || FALLBACK_IMAGE_DATA_URI}"
              alt="${listing.title}"
              class="saved-mini-item__img"
              loading="lazy"
            />
            <div class="saved-mini-item__body">
              <h4 class="saved-mini-item__title">${listing.title}</h4>
              <p class="saved-mini-item__meta">${listing.neighbourhood}, ${listing.cityLabel} · ${listing.typeLabel}</p>
            </div>
            <div class="saved-mini-item__price">
              <span class="price-rr price-rr--sm">
                <span class="price-rr__prefix">Rs.</span>
                <span class="price-rr__amount">${formatPKR(rent)}</span>
                <span class="price-rr__period">/mo</span>
              </span>
            </div>
            <a href="index.html#featured" class="btn-rr btn-rr-secondary btn-rr-sm" style="margin-left:auto;">
              View Details
            </a>
          </div>
        `;
      }).join('');

      // Graceful image fallbacks
      qsa('img', savedMiniList).forEach(img => {
        img.addEventListener('error', () => { img.src = FALLBACK_IMAGE_DATA_URI; }, { once: true });
      });
    }
  }

  // Recently viewed
  const recentIds = getRecentlyViewed();
  const statRecent = qs('#statRecent');
  if (statRecent) {
    statRecent.textContent = String(recentIds.length);
  }

  const recentList = qs('#recentList');
  if (recentList) {
    const recentListings = DEMO_LISTINGS.filter(l => recentIds.includes(l.id));

    if (recentListings.length === 0) {
      recentList.innerHTML = `
        <div class="dash-empty">
          <i class="bi bi-clock-history" aria-hidden="true"></i>
          <p class="dash-empty__title">No browsing history</p>
          <p class="dash-empty__text">Accommodations you inspect on RoomRent will appear here for quick access.</p>
        </div>
      `;
    } else {
      recentList.className = 'saved-mini-list';
      recentList.innerHTML = recentListings.map(listing => {
        const rent = getListingRent(listing);
        return `
          <div class="saved-mini-item">
            <img
              src="${listing.imageUrl || FALLBACK_IMAGE_DATA_URI}"
              alt="${listing.title}"
              class="saved-mini-item__img"
              loading="lazy"
            />
            <div class="saved-mini-item__body">
              <h4 class="saved-mini-item__title">${listing.title}</h4>
              <p class="saved-mini-item__meta">${listing.neighbourhood}, ${listing.cityLabel} · ${listing.typeLabel}</p>
            </div>
            <div class="saved-mini-item__price">
              <span class="price-rr price-rr--sm">
                <span class="price-rr__prefix">Rs.</span>
                <span class="price-rr__amount">${formatPKR(rent)}</span>
                <span class="price-rr__period">/mo</span>
              </span>
            </div>
            <a href="index.html#featured" class="btn-rr btn-rr-secondary btn-rr-sm" style="margin-left:auto;">
              View Details
            </a>
          </div>
        `;
      }).join('');

      qsa('img', recentList).forEach(img => {
        img.addEventListener('error', () => { img.src = FALLBACK_IMAGE_DATA_URI; }, { once: true });
      });
    }
  }

  // Direct Host Inquiries (from localStorage rr_inquiries_v1 + illustrative sample)
  const statInquiries = qs('#statInquiries');
  const inquiriesList = qs('#buyerInquiriesList');
  let storedInquiries = [];
  try {
    const raw = JSON.parse(localStorage.getItem('rr_inquiries_v1') || '[]');
    if (Array.isArray(raw)) storedInquiries = raw;
  } catch { /* ignore */ }

  if (statInquiries) {
    statInquiries.textContent = String(storedInquiries.length > 0 ? storedInquiries.length : 1);
  }

  if (inquiriesList && storedInquiries.length > 0) {
    inquiriesList.innerHTML = storedInquiries.map(inq => {
      const listing = DEMO_LISTINGS.find(l => l.id === inq.listingId);
      const imgUrl = listing?.imageUrl || FALLBACK_IMAGE_DATA_URI;
      const rent = formatPKR(inq.rentPKR || getListingRent(listing));
      return `
        <div class="saved-mini-item">
          <img src="${imgUrl}" alt="${inq.listingTitle || 'Listing'}" class="saved-mini-item__img" loading="lazy" />
          <div class="saved-mini-item__body">
            <h4 class="saved-mini-item__title">${inq.listingTitle || 'Room Inquiry'}</h4>
            <p class="saved-mini-item__meta"><span class="badge bg-success-subtle text-success">Inquiry Sent</span> · ${inq.cityLabel || ''}</p>
            <p class="saved-mini-item__quote">"${inq.message || ''}"</p>
          </div>
          <div class="saved-mini-item__price">
            <span class="price-rr price-rr--sm">
              <span class="price-rr__prefix">Rs.</span>
              <span class="price-rr__amount">${rent}</span>
              <span class="price-rr__period">/mo</span>
            </span>
          </div>
        </div>
      `;
    }).join('');
  }

  // GSAP subtle entrance for dashboard cards
  if (typeof window !== 'undefined' && window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.gsap.fromTo('.stat-card',
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out' }
    );
    window.gsap.fromTo('.dash-card',
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.6, stagger: 0.12, ease: 'power3.out', delay: 0.15 }
    );
  }

  // Sync inquiries from Supabase when signed in via Supabase Auth
  fetchStudentInquiriesFromSupabase().then((remoteInqs) => {
    if (!Array.isArray(remoteInqs) || remoteInqs.length === 0) return;
    if (statInquiries) statInquiries.textContent = String(remoteInqs.length);
    if (!inquiriesList) return;
    inquiriesList.innerHTML = remoteInqs.map(inq => {
      const title = inq.room_listings?.title || 'Room Inquiry';
      const city = inq.room_listings?.city || '';
      const rent = formatPKR(inq.room_listings?.rent_pkr || 15000);
      return `
        <div class="saved-mini-item">
          <img src="${FALLBACK_IMAGE_DATA_URI}" alt="${title}" class="saved-mini-item__img" loading="lazy" />
          <div class="saved-mini-item__body">
            <h4 class="saved-mini-item__title">${title}</h4>
            <p class="saved-mini-item__meta"><span class="badge bg-success-subtle text-success">${inq.status || 'sent'}</span> · ${city}</p>
            <p class="saved-mini-item__quote">"${inq.message || ''}"</p>
          </div>
          <div class="saved-mini-item__price">
            <span class="price-rr price-rr--sm">
              <span class="price-rr__prefix">Rs.</span>
              <span class="price-rr__amount">${rent}</span>
              <span class="price-rr__period">/mo</span>
            </span>
          </div>
        </div>
      `;
    }).join('');
  }).catch(() => {});
}

document.addEventListener('DOMContentLoaded', () => {
  initDashboard();
  initBuyerContent();
});
