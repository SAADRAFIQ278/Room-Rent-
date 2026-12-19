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
import { formatPKR, getListingRent, FALLBACK_IMAGE_DATA_URI } from './listings-data.js';
import { fetchApprovedListingsFromSupabase, fetchStudentInquiriesFromSupabase } from './supabase-data.js';

'use strict';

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

function renderMiniListingItem(listing) {
  const rent = getListingRent(listing);
  const safeTitle = escHtml(listing.title);
  const safeArea = escHtml(listing.neighbourhood);
  const safeCity = escHtml(listing.cityLabel);
  const safeType = escHtml(listing.typeLabel);
  const safeImg = escHtml(listing.imageUrl || FALLBACK_IMAGE_DATA_URI);
  return `
    <div class="saved-mini-item">
      <img src="${safeImg}" alt="${safeTitle}" class="saved-mini-item__img" loading="lazy" />
      <div class="saved-mini-item__body">
        <h4 class="saved-mini-item__title">${safeTitle}</h4>
        <p class="saved-mini-item__meta">${safeArea}, ${safeCity} · ${safeType}</p>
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
}

function initBuyerContent() {
  const profile = getProfile();
  const firstName = profile.name ? profile.name.split(' ')[0] : 'Student';

  // Greeting
  const welcomeTitle = qs('#dashWelcomeTitle');
  if (welcomeTitle) {
    welcomeTitle.textContent = `Good to see you, ${firstName}`;
  }

  const savedIds = getSavedIds();
  const recentIds = getRecentlyViewed();
  const statSaved = qs('#statSaved');
  const statRecent = qs('#statRecent');
  const savedMiniList = qs('#savedMiniList');
  const recentList = qs('#recentList');

  if (statSaved) statSaved.textContent = '0';
  if (statRecent) statRecent.textContent = '0';

  fetchApprovedListingsFromSupabase().then((liveListings) => {
    const source = Array.isArray(liveListings) ? liveListings : [];

    const savedListings = source.filter(l => savedIds.has(l.id));
    if (statSaved) statSaved.textContent = String(savedListings.length);
    if (savedMiniList) {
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
        savedMiniList.innerHTML = savedListings.map(renderMiniListingItem).join('');
        qsa('img', savedMiniList).forEach(img => {
          img.addEventListener('error', () => { img.src = FALLBACK_IMAGE_DATA_URI; }, { once: true });
        });
      }
    }

    const recentListings = source.filter(l => recentIds.includes(l.id));
    if (statRecent) statRecent.textContent = String(recentListings.length);
    if (recentList) {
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
        recentList.innerHTML = recentListings.map(renderMiniListingItem).join('');
        qsa('img', recentList).forEach(img => {
          img.addEventListener('error', () => { img.src = FALLBACK_IMAGE_DATA_URI; }, { once: true });
        });
      }
    }
  }).catch(() => {});

  // Direct Host Inquiries (Supabase live inquiries)
  const statInquiries = qs('#statInquiries');
  const inquiriesList = qs('#buyerInquiriesList');
  if (statInquiries) statInquiries.textContent = '0';

  // Sync inquiries from Supabase when signed in via Supabase Auth
  fetchStudentInquiriesFromSupabase().then((remoteInqs) => {
    if (!Array.isArray(remoteInqs)) return;
    if (statInquiries) statInquiries.textContent = String(remoteInqs.length);
    if (!inquiriesList || remoteInqs.length === 0) return;
    inquiriesList.innerHTML = remoteInqs.map(inq => {
      const title = escHtml(inq.room_listings?.title || 'Room Inquiry');
      const city = escHtml(inq.room_listings?.city || '');
      const status = escHtml(inq.status || 'sent');
      const msg = escHtml(inq.message || '');
      const rent = formatPKR(inq.room_listings?.rent_pkr || 15000);
      const imgs = Array.isArray(inq.room_listings?.images) ? inq.room_listings.images : [];
      const thumb = escHtml(imgs[0]?.url || (typeof imgs[0] === 'string' ? imgs[0] : FALLBACK_IMAGE_DATA_URI));
      return `
        <div class="saved-mini-item">
          <img src="${thumb}" alt="${title}" class="saved-mini-item__img" loading="lazy" />
          <div class="saved-mini-item__body">
            <h4 class="saved-mini-item__title">${title}</h4>
            <p class="saved-mini-item__meta"><span class="badge bg-success-subtle text-success">${status}</span> · ${city}</p>
            <p class="saved-mini-item__quote">"${msg}"</p>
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

  // GSAP subtle entrance for dashboard cards
  if (typeof window !== 'undefined' && window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.gsap.fromTo('.stat-card',
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.4, stagger: 0.06, ease: 'power2.out', clearProps: 'transform' }
    );
    window.gsap.fromTo('.dash-card',
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.45, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }
    );
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initDashboard();
  initBuyerContent();
});
