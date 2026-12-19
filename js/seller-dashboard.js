/**
 * RoomRent — Host / Seller Dashboard Controller
 * Connects directly to Supabase room_listings, Storage (listing-photos), and inquiries.
 */

import { initDashboard } from './dashboard.js';
import { formatPKR, FALLBACK_IMAGE_DATA_URI } from './listings-data.js';
import {
  fetchHostDashboardDataFromSupabase,
  submitListingToSupabase,
  toggleHostListingAvailability
} from './supabase-data.js';

'use strict';

window.__RR_DASH_READY = true;

const qs = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let sellerListings = [];
let sellerInquiries = [];

function renderSellerListings() {
  const container = qs('#sellerListingsContainer');
  if (!container) return;

  if (sellerListings.length === 0) {
    container.innerHTML = `
      <div class="dash-empty">
        <i class="bi bi-houses" aria-hidden="true"></i>
        <p class="dash-empty__title">No rooms published yet</p>
        <p class="dash-empty__text">Click "List New Accommodation" to upload photos and submit your first student room for admin approval.</p>
      </div>
    `;
  } else {
    container.className = 'saved-mini-list';
    container.innerHTML = sellerListings.map(item => {
      const modBadge = item.modStatus === 'approved'
        ? '<span class="badge bg-success-subtle text-success">Approved</span>'
        : (item.modStatus === 'rejected'
            ? '<span class="badge bg-danger-subtle text-danger">Rejected</span>'
            : '<span class="badge bg-warning-subtle text-warning-emphasis">Pending Approval</span>');
      const availLabel = item.isAvailable ? 'Available' : 'Reserved';
      const safeTitle = escHtml(item.title);
      const safeImg = escHtml(item.imageUrl || FALLBACK_IMAGE_DATA_URI);
      const safeArea = escHtml(item.neighbourhood);
      const safeCity = escHtml(item.cityLabel);
      const safeType = escHtml(item.typeLabel);
      return `
        <div class="listing-manage-item" data-id="${escHtml(item.id)}">
          <img
            src="${safeImg}"
            alt="${safeTitle}"
            class="listing-manage-item__img"
          />
          <div class="listing-manage-item__body">
            <h4 class="listing-manage-item__title">${safeTitle}</h4>
            <p class="listing-manage-item__meta">
              ${modBadge} · ${availLabel} · ${safeArea}, ${safeCity} · ${safeType}
            </p>
          </div>
          <div class="listing-manage-item__price">Rs. ${formatPKR(item.rentPKR)}/mo</div>
          <div class="listing-manage-item__actions">
            <button type="button" class="btn-rr btn-rr-secondary btn-rr-sm btn-toggle-avail" data-action="toggle-status">
              ${item.isAvailable ? 'Mark Reserved' : 'Mark Available'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    qsa('.btn-toggle-avail', container).forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const parent = e.target.closest('.listing-manage-item');
        const id = parent?.dataset.id;
        const listing = sellerListings.find(l => l.id === id);
        if (!listing) return;

        const nextAvail = !listing.isAvailable;
        btn.disabled = true;
        const res = await toggleHostListingAvailability(id, nextAvail);
        if (res.ok) {
          listing.isAvailable = nextAvail;
        }
        renderSellerListings();
      });
    });
  }

  const statActive = qs('#statActiveListings');
  if (statActive) {
    statActive.textContent = String(sellerListings.length);
  }

  const statRent = qs('#statRentPotential');
  if (statRent) {
    const totalRent = sellerListings.reduce((sum, l) => sum + Number(l.rentPKR || 0), 0);
    statRent.textContent = `Rs. ${formatPKR(totalRent)}`;
  }
}

function renderInquiries() {
  const container = qs('#sellerInquiriesList');
  const countEl = qs('#statInquiriesCount');
  const badgeEl = qs('#sellerInquiriesBadge');
  const sidebarBadgeEl = qs('#sidebarInquiriesBadge');

  if (countEl) countEl.textContent = String(sellerInquiries.length);
  if (sidebarBadgeEl) sidebarBadgeEl.textContent = String(sellerInquiries.length);
  if (badgeEl) badgeEl.textContent = `${sellerInquiries.length} Conversation${sellerInquiries.length === 1 ? '' : 's'}`;
  if (!container) return;

  if (sellerInquiries.length === 0) {
    container.innerHTML = `
      <div class="dash-empty">
        <i class="bi bi-chat-left-text" aria-hidden="true"></i>
        <p class="dash-empty__title">No student inquiries yet</p>
        <p class="dash-empty__text">Once your listings are approved, student viewing inquiries will appear here.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = sellerInquiries.map((inq) => `
    <div class="p-4 border-bottom" style="background:var(--clr-surface);">
      <div class="d-flex justify-content-between align-items-baseline mb-2 flex-wrap gap-2">
        <h5 style="font-size:var(--text-sm);font-weight:700;margin:0;color:var(--clr-text-primary);">
          ${escHtml(inq.studentName)} <span class="text-muted fw-normal" style="font-size:var(--text-xs);">(${escHtml(inq.contact)})</span>
        </h5>
        <span class="text-muted" style="font-size:var(--text-xs);">${escHtml(inq.date)}</span>
      </div>
      <p style="font-size:var(--text-sm);color:var(--clr-text-secondary);margin-bottom:var(--space-2);">
        "${escHtml(inq.message)}"
      </p>
      <span class="text-muted" style="font-size:var(--text-xs);">
        <i class="bi bi-tag" aria-hidden="true"></i> Regarding: ${escHtml(inq.listingTitle)}
      </span>
    </div>
  `).join('');
}

function initNewListingModal() {
  const modal = qs('#newListingModal');
  const backdrop = qs('#newListingBackdrop');
  const openBtn1 = qs('#btnOpenNewListing');
  const openBtn2 = qs('#btnQuickAdd');
  const closeBtn = qs('#newListingClose');
  const cancelBtn = qs('#newListingCancel');
  const form = qs('#newListingForm');
  const photoInput = qs('#listingPhotos');
  const previewWrap = qs('#listingPhotoPreview');
  const errorEl = qs('#listingSubmitError');
  const submitBtn = qs('#newListingSubmitBtn');

  const open = () => {
    if (!modal) return;
    if (errorEl) errorEl.hidden = true;
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => modal.classList.add('is-open'));
    if (window.gsap) {
      window.gsap.fromTo('#newListingModal .rd-modal__container', { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.22, clearProps: 'transform' });
    }
  };

  const close = () => {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modal.hidden = true;
  };

  photoInput?.addEventListener('change', () => {
    if (!previewWrap) return;
    previewWrap.innerHTML = '';
    const files = Array.from(photoInput.files || []).slice(0, 5);
    files.forEach((file) => {
      const url = URL.createObjectURL(file);
      const img = document.createElement('img');
      img.src = url;
      img.alt = file.name;
      img.style.cssText = 'width:68px;height:52px;object-fit:cover;border-radius:8px;border:1px solid var(--clr-border);';
      img.onload = () => URL.revokeObjectURL(url);
      previewWrap.appendChild(img);
    });
  });

  openBtn1?.addEventListener('click', open);
  openBtn2?.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);
  cancelBtn?.addEventListener('click', close);
  backdrop?.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) close();
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (errorEl) errorEl.hidden = true;

    const title = qs('#listingTitle')?.value.trim();
    const city = qs('#listingCity')?.value || 'lahore';
    const type = qs('#listingType')?.value || 'room';
    const rent = parseInt(qs('#listingRent')?.value, 10);
    const neighbourhood = qs('#listingNeighbourhood')?.value.trim();
    const campusDistance = qs('#listingCampusDistance')?.value.trim();
    const description = qs('#listingDescription')?.value.trim();
    const files = photoInput?.files || [];

    if (!title || isNaN(rent) || !neighbourhood || !description) {
      if (errorEl) {
        errorEl.textContent = 'Please fill in title, rent, neighbourhood, and description.';
        errorEl.hidden = false;
      }
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = files.length ? 'Uploading photos & publishing…' : 'Publishing…';
    }

    try {
      const cityLabel = city.charAt(0).toUpperCase() + city.slice(1);
      const res = await submitListingToSupabase({
        title,
        cityLabel,
        neighbourhood,
        campusDistance,
        description,
        propertyType: type,
        rentPKR: rent,
        files
      });

      if (!res.ok || !res.listing) {
        if (errorEl) {
          errorEl.textContent = res.error || 'Could not publish accommodation.';
          errorEl.hidden = false;
        }
        return;
      }

      sellerListings.unshift({
        ...res.listing,
        modStatus: res.listing.status || 'pending',
        isAvailable: res.listing.availability !== 'occupied'
      });
      renderSellerListings();
      form.reset();
      if (previewWrap) previewWrap.innerHTML = '';
      close();
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Publish Accommodation';
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  initNewListingModal();
  await initDashboard();

  const hostData = await fetchHostDashboardDataFromSupabase().catch(() => null);
  if (hostData) {
    sellerListings = hostData.listings.map(l => ({
      ...l,
      modStatus: l.status || 'pending',
      isAvailable: l.availability !== 'occupied'
    }));
    sellerInquiries = hostData.inquiries.map(i => ({
      studentName: i.sender_name,
      contact: i.sender_email || 'Student',
      date: i.created_at ? new Date(i.created_at).toLocaleDateString() : '',
      message: i.message,
      listingTitle: i.room_listings?.title || 'Room Listing'
    }));
  }

  renderSellerListings();
  renderInquiries();
});
