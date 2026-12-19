/**
 * RoomRent — Room Details Modal
 * Premium Editorial Real Estate Edition
 *
 * Exports:
 *   initRoomDetail()   — call once on page load; wires the modal shell
 *   openDetail(id)     — open modal for a specific listing id
 *   closeDetail()      — close modal with GSAP transition
 */

import { DEMO_LISTINGS, formatPKR, getListingRent, FALLBACK_IMAGE_DATA_URI } from './listings-data.js';
import { isSaved, toggleSaved } from './saved-rooms.js';
import { getUser } from './auth.js';
import { addRecentlyViewed } from './profile-store.js';
import { animateModalOpen, animateModalClose } from './animations.js';
import { submitInquiryToSupabase, submitReportToSupabase } from './supabase-data.js';

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const INQUIRIES_LS_KEY = 'rr_inquiries_v1';

function saveInquiryRecord(record) {
  try {
    const raw = localStorage.getItem(INQUIRIES_LS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = Array.isArray(list) ? list : [];
    next.unshift(record);
    localStorage.setItem(INQUIRIES_LS_KEY, JSON.stringify(next));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'Unable to save inquiry locally. Please check browser storage settings.' };
  }
}

function isValidContact(value) {
  const v = String(value || '').trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const digits = v.replace(/\D/g, '');
  const isPhone = /^\+?[\d\s\-()]{7,20}$/.test(v) && digits.length >= 7;
  return isEmail || isPhone;
}

const qs  = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

const AVAILABILITY_CONFIG = {
  'available': { tagClass: 'tag-rr-green',   label: 'Available' },
  'limited':   { tagClass: 'tag-rr-amber',   label: null        },
  'occupied':  { tagClass: 'tag-rr-neutral', label: 'Occupied'  },
};

const FURNISHING_LABELS = {
  'furnished':      'Fully furnished',
  'semi-furnished': 'Semi-furnished',
  'unfurnished':    'Unfurnished',
};

const BATHROOM_LABELS = {
  'attached': 'Attached bathroom',
  'shared':   'Shared bathroom',
};

const GENDER_LABELS = {
  'any':    'Open to all students',
  'male':   'Male students only',
  'female': 'Female students only',
};

const LIFESTYLE_META = {
  'quiet-hours': { icon: 'bi-moon-stars', text: 'Quiet study hours observed'  },
  'non-smoker':  { icon: 'bi-wind',       text: 'Strictly non-smoking space' },
};

/* Gallery state */
let galleryImages  = [];
let activeImgIndex = 0;

function setActiveImage(index) {
  const thumbsEl = qs('#rdThumbs');
  const mainImg  = qs('#rdMainImg');
  if (!thumbsEl || !mainImg) return;
  if (!galleryImages.length) return;

  if (index < 0) index = galleryImages.length - 1;
  if (index >= galleryImages.length) index = 0;

  activeImgIndex = index;
  const { url, alt } = galleryImages[index];
  mainImg.src = url || FALLBACK_IMAGE_DATA_URI;
  mainImg.alt = alt || 'Room photo';

  qsa('.rd-thumb', thumbsEl).forEach((t, i) => {
    const isAct = i === index;
    t.classList.toggle('is-active', isAct);
    t.setAttribute('aria-selected', String(isAct));
    t.setAttribute('tabindex', isAct ? '0' : '-1');
  });
}

/* ----------------------------------------------------------------
   Build modal inner content from a listing object
---------------------------------------------------------------- */
function buildModalContent(listing) {
  const {
    id, title, cityLabel, neighbourhood, universityNear, distanceKm,
    typeLabel, availability, availabilityLabel,
    description, facilities, lifestyle,
    bedrooms, bathrooms, furnishing, genderPref,
    imageUrl, imageAlt, gallery,
  } = listing;

  const rentAmount = getListingRent(listing);
  const formattedRent = formatPKR(rentAmount);

  const avail     = AVAILABILITY_CONFIG[availability] || AVAILABILITY_CONFIG['available'];
  const availText = avail.label ?? (availabilityLabel || 'Available');
  const distStr   = distanceKm
    ? `${distanceKm} km from ${universityNear}`
    : (universityNear ? `Near ${universityNear}` : cityLabel);

  // Use curated gallery if available, otherwise construct authentic 3-view set
  if (gallery && Array.isArray(gallery) && gallery.length > 0) {
    galleryImages = gallery.map(g => ({
      url: g.url || imageUrl || FALLBACK_IMAGE_DATA_URI,
      alt: g.alt || title
    }));
  } else {
    galleryImages = [
      { url: imageUrl || FALLBACK_IMAGE_DATA_URI, alt: imageAlt || title },
      { url: 'images/listings/study-1.jpg', alt: `${title} — Study nook` },
      { url: 'images/listings/bath-1.jpg', alt: `${title} — Ensuite washroom` }
    ];
  }
  activeImgIndex = 0;

  const safeTitle = escHtml(title);
  const safeDesc = escHtml(description);
  const safeArea = escHtml(neighbourhood);
  const safeCity = escHtml(cityLabel);
  const safeType = escHtml(typeLabel);
  const safeDist = escHtml(distStr);

  const thumbsHtml = galleryImages.map((img, i) => `
    <button class="rd-thumb${i === 0 ? ' is-active' : ''}"
      type="button"
      role="tab" aria-selected="${i === 0}"
      aria-label="View photo ${i + 1}" data-index="${i}"
      tabindex="${i === 0 ? '0' : '-1'}">
      <img src="${escHtml(img.url)}" alt="" loading="lazy" decoding="async" />
    </button>`).join('');

  const facilitiesHtml = (facilities || []).map(f => `
    <li class="rd-facility">
      <span class="rd-facility__icon" aria-hidden="true"><i class="bi ${escHtml(f.icon)}"></i></span>
      <span class="rd-facility__label">${escHtml(f.label)}</span>
    </li>`).join('');

  const detailPills = [];
  if (furnishing) detailPills.push({ icon: 'bi-couch',        text: FURNISHING_LABELS[furnishing] || furnishing });
  if (bathrooms)  detailPills.push({ icon: 'bi-droplet-half', text: BATHROOM_LABELS[bathrooms]    || bathrooms  });
  if (bedrooms)   detailPills.push({ icon: 'bi-door-closed',  text: `${bedrooms} bedroom${bedrooms > 1 ? 's' : ''}` });
  if (genderPref && genderPref !== 'any')
                  detailPills.push({ icon: 'bi-people',       text: GENDER_LABELS[genderPref]     || genderPref });

  const detailPillsHtml = detailPills.map(p => `
    <li class="rd-detail-pill">
      <i class="bi ${p.icon}" aria-hidden="true"></i>
      <span>${p.text}</span>
    </li>`).join('');

  const lifestyleHtml = lifestyle && lifestyle.length ? `
    <section class="rd-section" aria-labelledby="rd-lifestyle-heading">
      <h3 class="rd-section__heading" id="rd-lifestyle-heading">Living Guidelines &amp; Atmosphere</h3>
      <ul class="rd-lifestyle-list" role="list">
        ${lifestyle.map(tag => {
          const meta = LIFESTYLE_META[tag];
          if (!meta) return '';
          return `<li class="rd-lifestyle-item">
            <i class="bi ${meta.icon}" aria-hidden="true"></i>
            <span>${meta.text}</span>
          </li>`;
        }).join('')}
      </ul>
    </section>` : '';

  const detailPillsSection = detailPills.length ? `
    <section class="rd-section" aria-labelledby="rd-details-heading">
      <h3 class="rd-section__heading" id="rd-details-heading">Accommodation Highlights</h3>
      <ul class="rd-detail-pills" role="list">${detailPillsHtml}</ul>
    </section>` : '';

  return `
    <div class="rd-gallery">
      <div class="rd-gallery__main img-placeholder" id="rdMainImgWrap">
        <img id="rdMainImg" src="${escHtml(galleryImages[0].url)}" alt="${escHtml(galleryImages[0].alt)}"
          loading="eager" decoding="async" />
        <div class="rd-gallery__controls">
          <button class="rd-gallery__arrow rd-gallery__arrow--prev" id="rdPrev" type="button" aria-label="Previous photo">
            <i class="bi bi-chevron-left" aria-hidden="true"></i>
          </button>
          <button class="rd-gallery__arrow rd-gallery__arrow--next" id="rdNext" type="button" aria-label="Next photo">
            <i class="bi bi-chevron-right" aria-hidden="true"></i>
          </button>
        </div>
      </div>
      <div class="rd-gallery__thumbs" role="tablist" aria-label="Property photography" id="rdThumbs">
        ${thumbsHtml}
      </div>
    </div>

    <div class="rd-panel">
      <div class="rd-panel__header">
        <div class="rd-header-badges">
          <span class="tag-rr tag-rr-neutral rd-type-badge">${safeType}</span>
          <span class="tag-rr ${avail.tagClass}">
            <span class="tag-rr__dot" aria-hidden="true"></span>
            ${escHtml(availText)}
          </span>
        </div>
        <h2 class="rd-title" id="rdModalTitle">${safeTitle}</h2>
        <p class="rd-location">
          <i class="bi bi-geo-alt-fill" aria-hidden="true"></i>
          <strong>${safeArea}, ${safeCity}</strong>
          <span class="rd-location__dist">&nbsp;·&nbsp;${safeDist}</span>
        </p>
        <div class="rd-price-row">
          <span class="price-rr price-rr--lg" aria-label="Rs. ${formattedRent} per month">
            <span class="price-rr__prefix" aria-hidden="true">Rs.</span>
            <span class="price-rr__amount" aria-hidden="true">${formattedRent}</span>
            <span class="price-rr__period" aria-hidden="true">/month</span>
          </span>
          <span class="rd-bills-note">Inclusive of standard campus utilities</span>
        </div>
      </div>

      <section class="rd-section" aria-labelledby="rd-desc-heading">
        <h3 class="rd-section__heading" id="rd-desc-heading">About This Space</h3>
        <p class="rd-description">${safeDesc}</p>
      </section>

      ${detailPillsSection}

      <section class="rd-section" aria-labelledby="rd-facilities-heading">
        <h3 class="rd-section__heading" id="rd-facilities-heading">Amenities &amp; Utilities</h3>
        <ul class="rd-facilities-grid" role="list">${facilitiesHtml}</ul>
      </section>

      ${lifestyleHtml}

      <div class="rd-demo-note" role="note">
        <i class="bi bi-shield-check" aria-hidden="true"></i>
        <span>Verified RoomRent listing. Direct inquiries are delivered securely to the property host.</span>
      </div>

      <form class="rd-inquiry-box" id="rdInquiryForm" novalidate aria-labelledby="rd-inquiry-heading">
        <h3 class="rd-inquiry-box__title" id="rd-inquiry-heading">
          <i class="bi bi-chat-square-text" aria-hidden="true"></i>
          <span>Direct Inquiry to Host</span>
        </h3>
        <div class="rd-inquiry-grid">
          <div class="rd-inquiry-field">
            <label for="rdInqName" class="rd-inquiry-label">Full Name <span class="rd-inquiry-req" aria-hidden="true">*</span></label>
            <input type="text" id="rdInqName" class="rd-inquiry-input" placeholder="e.g. Ayesha Khan" required autocomplete="name" />
          </div>
          <div class="rd-inquiry-field">
            <label for="rdInqContact" class="rd-inquiry-label">Phone or Email <span class="rd-inquiry-req" aria-hidden="true">*</span></label>
            <input type="text" id="rdInqContact" class="rd-inquiry-input" placeholder="03xx-xxxxxxx or email" required />
          </div>
          <div class="rd-inquiry-field rd-inquiry-field--full">
            <label for="rdInqMoveIn" class="rd-inquiry-label">Preferred Move-in (Optional)</label>
            <input type="text" id="rdInqMoveIn" class="rd-inquiry-input" placeholder="e.g. Fall semester / Next month" />
          </div>
          <div class="rd-inquiry-field rd-inquiry-field--full">
            <label for="rdInqMessage" class="rd-inquiry-label">Message <span class="rd-inquiry-req" aria-hidden="true">*</span></label>
            <textarea id="rdInqMessage" class="rd-inquiry-input rd-inquiry-textarea" rows="2" placeholder="Ask about availability, utilities, or visiting hours for ${safeTitle}..." required></textarea>
          </div>
        </div>
        <div class="rd-inquiry-status" id="rdInquiryStatus" role="status" aria-live="polite" hidden></div>
      </form>

      <div class="rd-cta-block">
        <button type="submit" form="rdInquiryForm" class="btn-rr btn-rr-primary rd-inquiry-btn" id="rdInquiryBtn"
          aria-label="Send an inquiry about ${safeTitle}">
          <i class="bi bi-chat-text" aria-hidden="true"></i>
          <span>Send Inquiry to Host</span>
        </button>
        <button type="button" class="btn-rr btn-rr-secondary rd-save-modal-btn" id="rdSaveBtn"
          aria-pressed="false" aria-label="Save to shortlist">
          <i class="bi bi-bookmark" aria-hidden="true"></i>
          <span>Save to Shortlist</span>
        </button>
      </div>

      <div class="mt-3 pt-2 border-top d-flex flex-column gap-2">
        <button type="button" class="btn-rr btn-rr-ghost btn-rr-sm align-self-start px-2" id="rdReportToggle" aria-expanded="false">
          <i class="bi bi-flag" aria-hidden="true"></i> Report this listing
        </button>
        <form id="rdReportForm" class="rd-inquiry-box mb-0" hidden novalidate>
          <h4 class="rd-inquiry-box__title"><i class="bi bi-flag" aria-hidden="true"></i> Report Issue to Moderator</h4>
          <div class="mb-2">
            <label for="rdReportCategory" class="rd-inquiry-label">Reason</label>
            <select id="rdReportCategory" class="rd-inquiry-input">
              <option value="Inaccurate Listing Info">Inaccurate Listing Info</option>
              <option value="Misleading Photos">Misleading Photos</option>
              <option value="Advance Deposit Dispute">Advance Deposit Dispute</option>
              <option value="Safety Concern">Safety Concern</option>
            </select>
          </div>
          <div class="mb-2">
            <label for="rdReportDetails" class="rd-inquiry-label">Details</label>
            <textarea id="rdReportDetails" class="rd-inquiry-input rd-inquiry-textarea" rows="2" placeholder="Describe the issue clearly..." required></textarea>
          </div>
          <div class="rd-inquiry-status" id="rdReportStatus" role="status" hidden></div>
          <button type="submit" class="btn-rr btn-rr-secondary btn-rr-sm mt-2" id="rdReportSubmitBtn">Submit Report</button>
        </form>
      </div>
    </div>
  `;
}

function getFocusableEls(root) {
  return qsa(
    'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
    root
  ).filter(el => !el.closest('[hidden]') && el.offsetParent !== null);
}

let lastFocusedEl = null;

/* ----------------------------------------------------------------
   Open modal
---------------------------------------------------------------- */
export function openDetail(id) {
  const source = (typeof window !== 'undefined' && Array.isArray(window.__RR_LIVE_LISTINGS__))
    ? window.__RR_LIVE_LISTINGS__
    : [];
  const listing = source.find(l => l.id === id) || DEMO_LISTINGS.find(l => l.id === id);
  if (!listing) {
    console.warn('RoomRent: listing not found:', id);
    return;
  }

  const modal     = qs('#roomDetailModal');
  const container = qs('.rd-modal__container', modal);
  const body      = qs('#rdModalBody');

  if (!modal || !body || !container) return;

  lastFocusedEl = document.activeElement;
  addRecentlyViewed(listing.id);
  body.innerHTML = buildModalContent(listing);

  // Handle image fallbacks in gallery
  qsa('img', body).forEach(img => {
    img.addEventListener('error', () => {
      img.src = FALLBACK_IMAGE_DATA_URI;
    }, { once: true });
  });

  // Gallery controls
  qs('#rdPrev')?.addEventListener('click', () => setActiveImage(activeImgIndex - 1));
  qs('#rdNext')?.addEventListener('click', () => setActiveImage(activeImgIndex + 1));

  qs('#rdThumbs')?.addEventListener('click', e => {
    const thumb = e.target.closest('.rd-thumb');
    if (thumb) setActiveImage(Number(thumb.dataset.index));
  });

  qs('#rdThumbs')?.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveImage(activeImgIndex + 1);
      qs('.rd-thumb.is-active')?.focus();
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveImage(activeImgIndex - 1);
      qs('.rd-thumb.is-active')?.focus();
    }
  });

  // Remove shimmer on main image load
  const mainImg = qs('#rdMainImg');
  const mainWrap = qs('#rdMainImgWrap');
  if (mainImg && mainWrap) {
    if (mainImg.complete && mainImg.naturalWidth > 0) {
      mainWrap.classList.remove('img-placeholder');
    } else {
      mainImg.addEventListener('load', () => mainWrap.classList.remove('img-placeholder'), { once: true });
    }
  }

  // Inquiry submission flow
  const inqForm    = qs('#rdInquiryForm', body);
  const inqBtn     = qs('#rdInquiryBtn', body);
  const inqName    = qs('#rdInqName', body);
  const inqContact = qs('#rdInqContact', body);
  const inqMoveIn  = qs('#rdInqMoveIn', body);
  const inqMsg     = qs('#rdInqMessage', body);
  const inqStatus  = qs('#rdInquiryStatus', body);

  const currentUser = getUser();
  if (currentUser) {
    if (inqName && !inqName.value) inqName.value = currentUser.name || '';
    if (inqContact && !inqContact.value) inqContact.value = currentUser.email || '';
  }

  const showInquiryStatus = (type, text) => {
    if (!inqStatus) return;
    inqStatus.hidden = false;
    inqStatus.className = `rd-inquiry-status rd-inquiry-status--${type}`;
    const icon = type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill';
    inqStatus.innerHTML = `<i class="bi ${icon}" aria-hidden="true"></i><span>${escHtml(text)}</span>`;
  };

  [inqName, inqContact, inqMsg].forEach(input => {
    input?.addEventListener('input', () => {
      input.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
    });
  });

  const handleInquirySubmit = async (e) => {
    if (e) e.preventDefault();
    if (!inqName || !inqContact || !inqMsg || !inqBtn) return;

    const nameVal    = inqName.value.trim();
    const contactVal = inqContact.value.trim();
    const moveInVal  = inqMoveIn?.value.trim() || '';
    const msgVal     = inqMsg.value.trim();

    const errors = [];
    let firstInvalid = null;

    if (nameVal.length < 2) {
      errors.push('Please enter your full name (at least 2 characters).');
      inqName.classList.add('is-invalid');
      inqName.setAttribute('aria-invalid', 'true');
      firstInvalid = firstInvalid || inqName;
    }
    if (!isValidContact(contactVal)) {
      errors.push('Please enter a valid phone number or email address.');
      inqContact.classList.add('is-invalid');
      inqContact.setAttribute('aria-invalid', 'true');
      firstInvalid = firstInvalid || inqContact;
    }
    if (msgVal.length < 10) {
      errors.push('Please enter a brief inquiry message (at least 10 characters).');
      inqMsg.classList.add('is-invalid');
      inqMsg.setAttribute('aria-invalid', 'true');
      firstInvalid = firstInvalid || inqMsg;
    }

    if (errors.length > 0) {
      showInquiryStatus('error', errors[0]);
      firstInvalid?.focus();
      return;
    }

    inqBtn.disabled = true;
    inqBtn.innerHTML = '<i class="bi bi-hourglass-split" aria-hidden="true"></i><span>Sending…</span>';

    if (listing.source === 'supabase') {
      const sbRes = await submitInquiryToSupabase({
        listingId:     listing.id,
        hostId:        listing.hostId,
        senderName:    nameVal,
        senderContact: contactVal,
        moveInDate:    moveInVal,
        message:       msgVal
      }).catch((err) => ({ ok: false, error: err?.message || 'Could not send inquiry.' }));

      if (!sbRes || !sbRes.ok) {
        showInquiryStatus('error', (sbRes && sbRes.error) || 'Please sign in first to send an inquiry to the host.');
        inqBtn.disabled = false;
        inqBtn.innerHTML = '<i class="bi bi-chat-text" aria-hidden="true"></i><span>Send Inquiry to Host</span>';
        return;
      }
    }

    saveInquiryRecord({
      id:            'inq-' + Date.now(),
      listingId:     listing.id,
      listingTitle:  listing.title,
      cityLabel:     listing.cityLabel,
      rentPKR:       getListingRent(listing),
      senderName:    nameVal,
      senderContact: contactVal,
      moveInDate:    moveInVal,
      message:       msgVal,
      createdAt:     new Date().toISOString(),
      status:        'sent'
    });

    showInquiryStatus('success', `Inquiry sent for "${listing.title}"! Your message has been delivered to the host.`);
    inqMsg.value = '';
    if (inqMoveIn) inqMoveIn.value = '';

    inqBtn.innerHTML = '<i class="bi bi-check-circle-fill" aria-hidden="true"></i><span>Inquiry Sent!</span>';
    inqBtn.classList.add('is-sent');
    inqBtn.disabled = true;
    setTimeout(() => {
      if (!qs('#rdInquiryBtn')) return;
      inqBtn.innerHTML = '<i class="bi bi-chat-text" aria-hidden="true"></i><span>Send Another Inquiry</span>';
      inqBtn.classList.remove('is-sent');
      inqBtn.disabled = false;
    }, 2400);
  };

  inqForm?.addEventListener('submit', handleInquirySubmit);
  inqBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    handleInquirySubmit(e);
  });

  // Save button in modal
  const saveBtn = qs('#rdSaveBtn');
  if (saveBtn) {
    const syncSaveState = () => {
      const alreadySaved = isSaved(id);
      saveBtn.setAttribute('aria-pressed', String(alreadySaved));
      saveBtn.setAttribute('aria-label', alreadySaved ? 'Remove from shortlist' : 'Save to shortlist');
      saveBtn.classList.toggle('is-saved', alreadySaved);
      saveBtn.innerHTML = alreadySaved
        ? '<i class="bi bi-bookmark-fill" aria-hidden="true"></i><span>Saved to Shortlist</span>'
        : '<i class="bi bi-bookmark" aria-hidden="true"></i><span>Save to Shortlist</span>';
    };

    syncSaveState();

    saveBtn.addEventListener('click', () => {
      toggleSaved(id);
      syncSaveState();
    });
  }

  // Report listing toggle & submission
  const reportToggle = qs('#rdReportToggle');
  const reportForm = qs('#rdReportForm');
  const reportStatus = qs('#rdReportStatus');
  const reportSubmit = qs('#rdReportSubmitBtn');

  reportToggle?.addEventListener('click', () => {
    if (!reportForm) return;
    const willOpen = reportForm.hidden;
    reportForm.hidden = !willOpen;
    reportToggle.setAttribute('aria-expanded', String(willOpen));
  });

  reportForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (reportStatus) reportStatus.hidden = true;
    const category = qs('#rdReportCategory')?.value || 'Inaccurate Listing Info';
    const details = qs('#rdReportDetails')?.value.trim() || '';
    if (details.length < 10) {
      if (reportStatus) {
        reportStatus.className = 'rd-inquiry-status rd-inquiry-status--error';
        reportStatus.textContent = 'Please provide at least 10 characters explaining the issue.';
        reportStatus.hidden = false;
      }
      return;
    }
    if (reportSubmit) reportSubmit.disabled = true;
    const res = await submitReportToSupabase({ listingId: listing.id, category, details });
    if (reportSubmit) reportSubmit.disabled = false;
    if (!res.ok) {
      if (reportStatus) {
        reportStatus.className = 'rd-inquiry-status rd-inquiry-status--error';
        reportStatus.textContent = res.error || 'Could not submit report.';
        reportStatus.hidden = false;
      }
      return;
    }
    if (reportStatus) {
      reportStatus.className = 'rd-inquiry-status rd-inquiry-status--success';
      reportStatus.textContent = 'Report submitted to RoomRent moderators. Thank you.';
      reportStatus.hidden = false;
    }
    reportForm.reset();
  });

  // GSAP animation entrance
  modal.classList.add('is-open');
  document.body.classList.add('modal-open');
  animateModalOpen(modal, container);

  requestAnimationFrame(() => {
    qs('#rdClose')?.focus();
  });
}

/* ----------------------------------------------------------------
   Close modal
---------------------------------------------------------------- */
export function closeDetail() {
  const modal     = qs('#roomDetailModal');
  const container = qs('.rd-modal__container', modal);
  const body      = qs('#rdModalBody');
  if (!modal || !container) return;

  animateModalClose(modal, container, () => {
    modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    if (body) body.innerHTML = '';
    lastFocusedEl?.focus({ preventScroll: true });
    lastFocusedEl = null;
  });
}

/* ----------------------------------------------------------------
   Public init
---------------------------------------------------------------- */
export function initRoomDetail() {
  const modal    = qs('#roomDetailModal');
  const closeBtn = qs('#rdClose');
  const backdrop = qs('#rdBackdrop');

  if (!modal) return;

  closeBtn?.addEventListener('click', closeDetail);
  backdrop?.addEventListener('click', closeDetail);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeDetail();
    }
  });

  modal.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const focusable = getFocusableEls(modal);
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
