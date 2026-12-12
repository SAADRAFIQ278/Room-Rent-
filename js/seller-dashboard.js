/**
 * RoomRent — Host / Seller Dashboard Controller
 * Premium Editorial Real Estate Edition
 */

import { initDashboard } from './dashboard.js';
import { getProfile } from './profile-store.js';
import { formatPKR, FALLBACK_IMAGE_DATA_URI } from './listings-data.js';
import { fetchHostDashboardDataFromSupabase, submitListingToSupabase } from './supabase-data.js';

'use strict';

window.__RR_DASH_READY = true;

const qs  = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

let sellerListings = [
  {
    id: 'seller-001',
    title: 'Sunlit Studio in University Town, Peshawar',
    cityLabel: 'Peshawar',
    neighbourhood: 'University Town',
    typeLabel: 'Private Room',
    rentPKR: 12000,
    status: 'Available',
    views: 48,
    inquiriesCount: 2,
    imageUrl: 'images/listings/room-1.jpg',
  },
  {
    id: 'seller-002',
    title: 'Courtyard Suite in Gulberg III, Lahore',
    cityLabel: 'Lahore',
    neighbourhood: 'Gulberg III',
    typeLabel: 'Private Room',
    rentPKR: 14500,
    status: 'Available',
    views: 92,
    inquiriesCount: 1,
    imageUrl: 'images/listings/room-6.jpg',
  }
];

const mockInquiries = [
  {
    studentName: 'Hamza Tariq',
    university: 'LUMS (BSc Computer Science)',
    date: 'Yesterday at 4:15 PM',
    message: 'Hello! I am a 2nd year student at LUMS. Does the Gulberg room have an uninterrupted study desk and generator for load shedding?',
    listingTitle: 'Courtyard Suite in Gulberg III, Lahore'
  },
  {
    studentName: 'Ayesha Noor',
    university: 'UET Peshawar (Civil Eng)',
    date: '2 days ago',
    message: 'Salam, is the studio in University Town still available for next month? Looking to schedule a viewing with my family.',
    listingTitle: 'Sunlit Studio in University Town, Peshawar'
  },
  {
    studentName: 'Bilal Khan',
    university: 'Islamia College University',
    date: '3 days ago',
    message: 'Is parking available for a motorcycle on premises?',
    listingTitle: 'Sunlit Studio in University Town, Peshawar'
  }
];

function renderSellerListings() {
  const container = qs('#sellerListingsContainer');
  if (!container) return;

  container.className = 'saved-mini-list';
  container.innerHTML = sellerListings.map(item => `
    <div class="listing-manage-item" data-id="${item.id}">
      <img
        src="${item.imageUrl || FALLBACK_IMAGE_DATA_URI}"
        alt="${item.title}"
        class="listing-manage-item__img"
      />
      <div class="listing-manage-item__body">
        <h4 class="listing-manage-item__title">${item.title}</h4>
        <p class="listing-manage-item__meta">
          <span class="badge ${item.status === 'Available' ? 'bg-success' : 'bg-secondary'} me-2 status-badge">${item.status}</span>
          ${item.neighbourhood}, ${item.cityLabel} · <i class="bi bi-eye"></i> ${item.views} views · <i class="bi bi-chat"></i> ${item.inquiriesCount} inquiries
        </p>
      </div>
      <div class="listing-manage-item__price">
        <span class="price-rr price-rr--sm">
          <span class="price-rr__prefix">Rs.</span>
          <span class="price-rr__amount">${formatPKR(item.rentPKR)}</span>
          <span class="price-rr__period">/mo</span>
        </span>
      </div>
      <div class="listing-manage-item__actions">
        <button type="button" class="btn-rr btn-rr-secondary btn-rr-sm btn-toggle-avail" data-action="toggle-status">
          ${item.status === 'Available' ? 'Mark Reserved' : 'Mark Available'}
        </button>
      </div>
    </div>
  `).join('');

  qsa('.btn-toggle-avail', container).forEach(btn => {
    btn.addEventListener('click', (e) => {
      const parent = e.target.closest('.listing-manage-item');
      const id = parent.dataset.id;
      const listing = sellerListings.find(l => l.id === id);
      if (listing) {
        listing.status = listing.status === 'Available' ? 'Reserved' : 'Available';
        renderSellerListings();
      }
    });
  });

  const statActive = qs('#statActiveListings');
  if (statActive) {
    const activeCount = sellerListings.filter(l => l.status === 'Available').length;
    statActive.textContent = `${activeCount} Published`;
  }
}

function renderInquiries() {
  const container = qs('#sellerInquiriesList');
  if (!container) return;

  container.innerHTML = mockInquiries.map((inq, i) => `
    <div class="p-4 border-bottom" style="background:var(--clr-surface);">
      <div class="d-flex justify-content-between align-items-baseline mb-2">
        <h5 style="font-size:var(--text-sm);font-weight:700;margin:0;color:var(--clr-text-primary);">
          ${inq.studentName} <span class="text-muted fw-normal" style="font-size:var(--text-xs);">(${inq.university})</span>
        </h5>
        <span class="text-muted" style="font-size:var(--text-xs);">${inq.date}</span>
      </div>
      <p style="font-size:var(--text-sm);color:var(--clr-text-secondary);margin-bottom:var(--space-3);">
        "${inq.message}"
      </p>
      <div class="d-flex justify-content-between align-items-center">
        <span class="text-muted" style="font-size:var(--text-xs);"><i class="bi bi-tag"></i> Regarding: ${inq.listingTitle}</span>
        <button type="button" class="btn-rr btn-rr-secondary btn-rr-sm btn-reply" data-idx="${i}">
          <i class="bi bi-reply"></i> Reply to Student
        </button>
      </div>
    </div>
  `).join('');

  qsa('.btn-reply', container).forEach(btn => {
    btn.addEventListener('click', () => {
      btn.innerHTML = '<i class="bi bi-check2"></i> Reply Thread Opened';
      btn.disabled = true;
    });
  });
}

function initNewListingModal() {
  const modal    = qs('#newListingModal');
  const openBtn1 = qs('#btnOpenNewListing');
  const openBtn2 = qs('#btnQuickAdd');
  const closeBtn = qs('#newListingClose');
  const cancelBtn= qs('#newListingCancel');
  const form     = qs('#newListingForm');

  const open = () => {
    if (!modal) return;
    modal.hidden = false;
    modal.classList.add('is-open');
    if (window.gsap) {
      window.gsap.fromTo('.rd-modal__container', { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.35 });
    }
  };

  const close = () => {
    if (!modal) return;
    modal.hidden = true;
    modal.classList.remove('is-open');
  };

  openBtn1?.addEventListener('click', open);
  openBtn2?.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);
  cancelBtn?.addEventListener('click', close);

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = qs('#listingTitle')?.value.trim();
    const city = qs('#listingCity')?.value || 'peshawar';
    const type = qs('#listingType')?.value || 'room';
    const rent = parseInt(qs('#listingRent')?.value, 10);
    const neighbourhood = qs('#listingNeighbourhood')?.value.trim();

    if (!title || isNaN(rent)) return;

    const cityLabel = city.charAt(0).toUpperCase() + city.slice(1);
    const remoteRes = await submitListingToSupabase({
      title,
      cityLabel,
      neighbourhood: neighbourhood || 'Campus District',
      propertyType: type,
      rentPKR: rent,
      imageUrl: 'images/listings/room-4.jpg'
    }).catch(() => ({ ok: false, skipped: true }));

    if (remoteRes.ok && remoteRes.listing) {
      sellerListings.unshift({
        ...remoteRes.listing,
        status: 'Pending Approval',
        views: 0,
        inquiriesCount: 0
      });
    } else {
      sellerListings.unshift({
        id: `seller-${Date.now()}`,
        title,
        cityLabel,
        neighbourhood: neighbourhood || 'Campus District',
        typeLabel: type === 'room' ? 'Private Room' : (type === 'studio' ? 'Studio' : 'Apartment'),
        rentPKR: rent,
        status: 'Available',
        views: 1,
        inquiriesCount: 0,
        imageUrl: 'images/listings/room-4.jpg',
      });
    }

    renderSellerListings();
    form.reset();
    close();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initDashboard();
  renderSellerListings();
  renderInquiries();
  initNewListingModal();

  fetchHostDashboardDataFromSupabase().then((hostData) => {
    if (!hostData) return;
    if (hostData.listings.length > 0) {
      sellerListings = hostData.listings.map(l => ({
        ...l,
        status: l.status === 'approved' ? 'Approved' : (l.status === 'rejected' ? 'Rejected' : 'Pending Approval'),
        views: 0,
        inquiriesCount: hostData.inquiries.filter(i => i.listing_id === l.id).length
      }));
      renderSellerListings();
    }
    if (hostData.inquiries.length > 0) {
      mockInquiries.length = 0;
      hostData.inquiries.forEach(i => {
        mockInquiries.push({
          studentName: i.sender_name,
          university: i.sender_email || 'Student',
          date: new Date(i.created_at).toLocaleDateString(),
          message: i.message,
          listingTitle: i.room_listings?.title || 'Room Listing'
        });
      });
      renderInquiries();
    }
  }).catch(() => {});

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
});
