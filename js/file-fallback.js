/**
 * RoomRent — Classic Script Fallback for file:// protocol
 * Runs ONLY when ES module scripts are blocked (e.g. opening index.html via file://).
 * On http:// / https://, js/main.js sets window.__RR_MODULE_READY = true and this script exits.
 */
(function () {
  'use strict';

  function initFileFallback() {
    if (window.__RR_MODULE_READY) return;

    var qs = function (sel, root) { return (root || document).querySelector(sel); };
    var qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

    /* --- Theme toggle + localStorage persistence --- */
    (function initFallbackTheme() {
      var THEME_KEY = 'rr_theme_v1';
      var DASH_KEY = 'rr_dash_theme_v1';
      function getTheme() {
        try { return (localStorage.getItem(THEME_KEY) || localStorage.getItem(DASH_KEY)) === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; }
      }
      function applyTheme(t) {
        var resolved = t === 'dark' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', resolved);
        if (document.body) document.body.setAttribute('data-theme', resolved);
        qsa('[data-theme-toggle]').forEach(function (btn) {
          var isDark = resolved === 'dark';
          btn.setAttribute('aria-pressed', String(isDark));
          btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
          btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
          var icon = btn.querySelector('i');
          if (icon) icon.className = isDark ? 'bi bi-sun-fill' : 'bi bi-moon-stars';
          var lbl = btn.querySelector('.rr-theme-btn__label');
          if (lbl) lbl.textContent = isDark ? 'Light' : 'Dark';
        });
      }
      applyTheme(getTheme());
      qsa('[data-theme-toggle]').forEach(function (btn) {
        if (btn.dataset.themeBound === '1') return;
        btn.dataset.themeBound = '1';
        btn.addEventListener('click', function () {
          var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
          try { localStorage.setItem(THEME_KEY, next); localStorage.setItem(DASH_KEY, next); } catch (e) {}
          applyTheme(next);
        });
      });
    })();

    /* --- Navbar scroll elevation + Mobile drawer --- */
    (function initFallbackNavbar() {
      var navbar = qs('#rr-navbar');
      if (navbar) {
        var updateNavScrolled = function () {
          navbar.classList.toggle('is-scrolled', window.scrollY > 24);
        };
        window.addEventListener('scroll', updateNavScrolled, { passive: true });
        window.addEventListener('resize', updateNavScrolled, { passive: true });
        updateNavScrolled();
      }
      var toggle = qs('#navToggle');
      var drawer = qs('#mobileDrawer');
      var backdrop = qs('#drawerBackdrop');
      var closeBtn = qs('#drawerClose');
      if (toggle && drawer) {
        var closeDrawer = function () {
          drawer.classList.remove('is-open');
          drawer.setAttribute('aria-hidden', 'true');
          toggle.setAttribute('aria-expanded', 'false');
          document.body.style.overflow = '';
        };
        toggle.addEventListener('click', function () {
          drawer.classList.add('is-open');
          drawer.setAttribute('aria-hidden', 'false');
          toggle.setAttribute('aria-expanded', 'true');
          document.body.style.overflow = 'hidden';
        });
        if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
        if (backdrop) backdrop.addEventListener('click', closeDrawer);
        qsa('.rr-drawer__link', drawer).forEach(function (l) { l.addEventListener('click', closeDrawer); });
      }
    })();

    var EXTRA_DETAILS = {
      'listing-001': {
        propertyType: 'studio', furnishing: 'Fully furnished', bathrooms: 'Attached bathroom', bedrooms: 1, genderPref: 'Open to all students',
        gallery: [
          { url: 'images/listings/room-1.jpg', alt: 'Main studio bedroom with study table' },
          { url: 'images/listings/study-1.jpg', alt: 'Quiet study desk with natural daylight' },
          { url: 'images/listings/bath-1.jpg', alt: 'Attached tiled bathroom' }
        ],
        facilities: [
          { icon: 'bi-wifi', label: 'Fiber WiFi (30 Mbps)' },
          { icon: 'bi-sun', label: 'Solar UPS Backup' },
          { icon: 'bi-droplet', label: 'RO Filtered Water' },
          { icon: 'bi-shield-check', label: 'Gated Security' },
          { icon: 'bi-bicycle', label: 'Bike Parking' }
        ]
      },
      'listing-002': {
        propertyType: 'room', furnishing: 'Fully furnished', bathrooms: 'Attached bathroom', bedrooms: 1, genderPref: 'Open to all students',
        gallery: [
          { url: 'images/listings/room-2.jpg', alt: 'Private room with ergonomic study desk' },
          { url: 'images/listings/study-5.jpg', alt: 'Dedicated study space with lamp' },
          { url: 'images/listings/bath-1.jpg', alt: 'Modern en-suite washroom' }
        ],
        facilities: [
          { icon: 'bi-wifi', label: 'High-Speed Internet' },
          { icon: 'bi-snow', label: 'Inverter AC & Heating' },
          { icon: 'bi-lightning-charge', label: '24/7 Generator' },
          { icon: 'bi-cup-hot', label: 'Mess / Meal Option' },
          { icon: 'bi-door-closed', label: 'RFID Door Lock' }
        ]
      },
      'listing-003': {
        propertyType: 'apartment', furnishing: 'Fully furnished', bathrooms: 'Shared bathroom', bedrooms: 3, genderPref: 'Male students only',
        gallery: [
          { url: 'images/listings/room-3.jpg', alt: 'Comfortable twin bedroom' },
          { url: 'images/listings/living-1.jpg', alt: 'Shared study lounge' },
          { url: 'images/listings/kitchen-1.jpg', alt: 'Equipped communal kitchen' }
        ],
        facilities: [
          { icon: 'bi-wifi', label: 'Unlimited WiFi' },
          { icon: 'bi-egg-fried', label: 'Equipped Kitchen' },
          { icon: 'bi-car-front', label: 'Secure Parking' },
          { icon: 'bi-water', label: '24/7 Hot Water' }
        ]
      },
      'listing-004': {
        propertyType: 'room', furnishing: 'Semi-furnished', bathrooms: 'Shared bathroom', bedrooms: 2, genderPref: 'Open to all students',
        gallery: [
          { url: 'images/listings/room-4.jpg', alt: 'Bedroom with ceiling fan and desk' },
          { url: 'images/listings/study-1.jpg', alt: 'Quiet reading and laptop desk' },
          { url: 'images/listings/bath-1.jpg', alt: 'Clean shared washroom' }
        ],
        facilities: [
          { icon: 'bi-wifi', label: 'Shared WiFi' },
          { icon: 'bi-water', label: 'Sweet Water Line' },
          { icon: 'bi-shield-check', label: 'CCTV Security' },
          { icon: 'bi-fan', label: 'Air Cooler Facility' }
        ]
      },
      'listing-005': {
        propertyType: 'room', furnishing: 'Fully furnished', bathrooms: 'Attached bathroom', bedrooms: 1, genderPref: 'Open to all students',
        gallery: [
          { url: 'images/listings/room-8.jpg', alt: 'Quiet study bedroom with comfortable bed' },
          { url: 'images/listings/study-5.jpg', alt: 'Work desk with task lighting' },
          { url: 'images/listings/bath-1.jpg', alt: 'En-suite washroom with hot geyser' }
        ],
        facilities: [
          { icon: 'bi-wifi', label: 'Fiber Internet (50 Mbps)' },
          { icon: 'bi-book', label: 'Common Study Room' },
          { icon: 'bi-sun', label: 'Solar Power Backup' },
          { icon: 'bi-droplet', label: 'Filtered Drinking Water' },
          { icon: 'bi-clock', label: 'Strict 10 PM Study Hours' }
        ]
      },
      'listing-006': {
        propertyType: 'room', furnishing: 'Fully furnished', bathrooms: 'Attached bathroom', bedrooms: 1, genderPref: 'Open to all students',
        gallery: [
          { url: 'images/listings/room-3.jpg', alt: 'Courtyard suite bedroom' },
          { url: 'images/listings/study-5.jpg', alt: 'Spacious desk with garden view' },
          { url: 'images/listings/bath-1.jpg', alt: 'Modern bathroom with vanity' }
        ],
        facilities: [
          { icon: 'bi-wifi', label: 'Fiber WiFi' },
          { icon: 'bi-snow', label: 'Dual Inverter AC' },
          { icon: 'bi-lightning-charge', label: 'Generator Backup' },
          { icon: 'bi-tree', label: 'Open Study Garden' },
          { icon: 'bi-shield-check', label: 'Security Guard' }
        ]
      },
      'listing-007': {
        propertyType: 'hostel', furnishing: 'Fully furnished', bathrooms: 'Shared bathroom', bedrooms: 2, genderPref: 'Open to all students',
        gallery: [
          { url: 'images/listings/room-6.jpg', alt: 'Student hall dormitory room with bunk beds' },
          { url: 'images/listings/study-6.jpg', alt: 'Student workstations and study lounge' },
          { url: 'images/listings/living-1.jpg', alt: 'Common dining and mess hall' }
        ],
        facilities: [
          { icon: 'bi-wifi', label: 'High-Speed WiFi' },
          { icon: 'bi-sun', label: '24/7 Solar Electricity' },
          { icon: 'bi-cup-hot', label: 'Mess Meals Included' },
          { icon: 'bi-shield-check', label: '24/7 Wardens & Security' }
        ]
      },
      'listing-008': {
        propertyType: 'studio', furnishing: 'Fully furnished', bathrooms: 'Attached bathroom', bedrooms: 1, genderPref: 'Open to all students',
        gallery: [
          { url: 'images/listings/room-13.jpg', alt: 'Studio living and dining area' },
          { url: 'images/listings/kitchen-1.jpg', alt: 'Equipped modern kitchenette' },
          { url: 'images/listings/study-5.jpg', alt: 'Study desk and workstation' }
        ],
        facilities: [
          { icon: 'bi-wifi', label: '100 Mbps Dedicated Fiber' },
          { icon: 'bi-snow', label: 'Inverter AC' },
          { icon: 'bi-lightning-charge', label: '100% Standby Generator' },
          { icon: 'bi-car-front', label: 'Reserved Parking' }
        ]
      },
      'listing-009': {
        propertyType: 'room', furnishing: 'Fully furnished', bathrooms: 'Attached bathroom', bedrooms: 1, genderPref: 'Open to all students',
        gallery: [
          { url: 'images/listings/room-2.jpg', alt: 'Private room with wardrobe and desk' },
          { url: 'images/listings/study-1.jpg', alt: 'Well-lit study table' },
          { url: 'images/listings/bath-1.jpg', alt: 'Attached clean bathroom' }
        ],
        facilities: [
          { icon: 'bi-wifi', label: 'WiFi (30 Mbps)' },
          { icon: 'bi-sun', label: 'Solar UPS Backup' },
          { icon: 'bi-water', label: 'Hot Water Geyser' },
          { icon: 'bi-bicycle', label: 'Bike Parking' }
        ]
      },
      'listing-010': {
        propertyType: 'shared-room', furnishing: 'Fully furnished', bathrooms: 'Shared bathroom', bedrooms: 3, genderPref: 'Male students only',
        gallery: [
          { url: 'images/listings/room-6.jpg', alt: 'Shared hostel room with bunk beds and lockers' },
          { url: 'images/listings/study-6.jpg', alt: 'Common study lounge' },
          { url: 'images/listings/living-1.jpg', alt: 'Common dining hall' }
        ],
        facilities: [
          { icon: 'bi-wifi', label: 'Hostel WiFi' },
          { icon: 'bi-cup-hot', label: '3 Daily Meals' },
          { icon: 'bi-bus-front', label: 'Metro Bus Proximity' },
          { icon: 'bi-lightning', label: 'UPS Lighting Backup' }
        ]
      },
      'listing-011': {
        propertyType: 'hostel', furnishing: 'Semi-furnished', bathrooms: 'Shared bathroom', bedrooms: 2, genderPref: 'Male students only',
        gallery: [
          { url: 'images/listings/room-6.jpg', alt: 'Student hostel dormitory beds' },
          { url: 'images/listings/study-1.jpg', alt: 'Dedicated study desk with lamp' },
          { url: 'images/listings/living-1.jpg', alt: 'Common dining and tea area' }
        ],
        facilities: [
          { icon: 'bi-wifi', label: 'Free WiFi' },
          { icon: 'bi-bus-front', label: 'BRT Station (2 min)' },
          { icon: 'bi-shield-check', label: 'Secure Gate Access' },
          { icon: 'bi-water', label: 'Filtered Water' }
        ]
      }
    };

    var CANONICAL_CITIES = ['peshawar', 'islamabad', 'lahore', 'karachi'];
    function normalizeCity(val) {
      if (!val) return '';
      var raw = String(val).trim().toLowerCase();
      if (!raw || raw === 'all' || /^(all|any)\b/.test(raw)) return '';
      for (var i = 0; i < CANONICAL_CITIES.length; i++) {
        if (raw === CANONICAL_CITIES[i] || raw.indexOf(CANONICAL_CITIES[i]) !== -1) {
          return CANONICAL_CITIES[i];
        }
      }
      return raw;
    }

    var cards = qsa('#listingGrid .listing-card');
    var listingsById = {};
    var listingItems = cards.map(function (card, index) {
      var id = card.dataset.id || ('listing-' + (index + 1));
      var extra = EXTRA_DETAILS[id] || {};
      var imgEl = qs('.listing-card__image-wrap img', card);
      var typeEl = qs('.card-rr__image-tag', card);
      var cityTagEl = qs('.card-rr__city-tag', card);
      var availEl = qs('.listing-card__topline .tag-rr', card);
      var titleEl = qs('.listing-card__title', card);
      var hoodEl = qs('.listing-card__neighbourhood', card);
      var distEl = qs('.listing-card__distance', card);
      var descEl = qs('.listing-card__description', card);
      var rentEl = qs('.price-rr__amount', card);
      var facEls = qsa('.listing-card__facility', card);
      var lifeEls = qsa('.listing-card__lifestyle-tag', card);

      var rentText = rentEl ? rentEl.textContent.replace(/[^\d]/g, '') : '10000';
      var rentNum = parseInt(rentText, 10) || 10000;
      var domFacilities = facEls.map(function (f) {
        var iconEl = qs('i', f);
        var spanEl = qs('span', f);
        return {
          icon: iconEl ? iconEl.className.replace('bi ', '').trim() : 'bi-check-circle',
          label: spanEl ? spanEl.textContent.trim() : f.textContent.trim()
        };
      });
      var lifestyle = lifeEls.map(function (l) {
        var txt = l.textContent.toLowerCase();
        if (txt.indexOf('quiet') !== -1) return 'quiet-hours';
        if (txt.indexOf('smoker') !== -1) return 'non-smoker';
        return '';
      }).filter(Boolean);

      var item = {
        id: id,
        el: card,
        order: index,
        city: normalizeCity(card.dataset.city || (cityTagEl && cityTagEl.textContent)),
        cityLabel: cityTagEl ? cityTagEl.textContent.trim() : '',
        typeLabel: typeEl ? typeEl.textContent.trim() : 'Room',
        propertyType: extra.propertyType || '',
        availabilityText: availEl ? availEl.textContent.trim() : 'Available',
        availabilityClass: availEl ? availEl.className : 'tag-rr tag-rr-green',
        title: titleEl ? titleEl.textContent.trim() : '',
        neighbourhood: hoodEl ? hoodEl.textContent.trim() : '',
        distanceText: distEl ? distEl.textContent.trim() : '',
        description: descEl ? descEl.textContent.trim() : '',
        rentNum: rentNum,
        rentFormatted: rentEl ? rentEl.textContent.trim() : rentNum.toLocaleString('en-PK'),
        imageUrl: imgEl ? imgEl.getAttribute('src') : '',
        imageAlt: imgEl ? imgEl.getAttribute('alt') : '',
        gallery: extra.gallery || [{ url: imgEl ? imgEl.getAttribute('src') : '', alt: titleEl ? titleEl.textContent.trim() : '' }],
        facilities: extra.facilities || domFacilities,
        furnishing: extra.furnishing || 'Furnished',
        bathrooms: extra.bathrooms || 'Attached bathroom',
        bedrooms: extra.bedrooms || 1,
        genderPref: extra.genderPref || 'Open to all students',
        lifestyle: lifestyle
      };
      listingsById[id] = item;
      return item;
    });

    /* --- Saved state --- */
    var LS_KEY = 'rr_saved_ids_v1';
    var savedIds = new Set();
    try {
      var rawSaved = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
      if (Array.isArray(rawSaved)) {
        rawSaved.forEach(function (id) { if (listingsById[id]) savedIds.add(id); });
      }
    } catch (e) {}

    function persistSaved() {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(Array.from(savedIds)));
      } catch (e) {}
    }

    function syncSavedUI() {
      var count = savedIds.size;
      qsa('[data-listing-id]').forEach(function (btn) {
        var id = btn.dataset.listingId;
        var isS = savedIds.has(id);
        btn.setAttribute('aria-pressed', String(isS));
        btn.classList.toggle('is-saved', isS);
        var icon = qs('i', btn);
        if (icon) icon.className = isS ? 'bi bi-bookmark-fill' : 'bi bi-bookmark';
      });
      qsa('.saved-count-badge').forEach(function (badge) {
        badge.textContent = String(count);
        badge.hidden = count === 0;
      });
      renderSavedPanel();
    }

    function toggleSaved(id) {
      if (savedIds.has(id)) savedIds.delete(id);
      else savedIds.add(id);
      persistSaved();
      syncSavedUI();
      return savedIds.has(id);
    }

    function renderSavedPanel() {
      var panel = qs('#savedRoomsPanel');
      if (!panel) return;
      var grid = qs('#savedRoomsGrid', panel);
      var emptyEl = qs('#savedRoomsEmpty', panel);
      if (!grid || !emptyEl) return;

      var items = listingItems.filter(function (it) { return savedIds.has(it.id); });
      if (!items.length) {
        grid.innerHTML = '';
        grid.hidden = true;
        emptyEl.hidden = false;
        return;
      }
      emptyEl.hidden = true;
      grid.hidden = false;
      grid.innerHTML = '';

      items.forEach(function (item) {
        var card = document.createElement('article');
        card.className = 'saved-card';
        card.dataset.id = item.id;
        card.setAttribute('role', 'listitem');
        card.innerHTML =
          '<div class="saved-card__image">' +
            '<img src="' + item.imageUrl + '" alt="' + item.imageAlt + '" loading="lazy" />' +
          '</div>' +
          '<div class="saved-card__body">' +
            '<div class="saved-card__meta">' +
              '<span class="tag-rr tag-rr-neutral saved-card__type">' + item.typeLabel + '</span>' +
              '<span class="saved-card__city">' + item.cityLabel + '</span>' +
            '</div>' +
            '<h3 class="saved-card__title">' + item.title + '</h3>' +
            '<p class="saved-card__location"><i class="bi bi-geo-alt-fill" aria-hidden="true"></i> ' + item.neighbourhood + '</p>' +
            '<div class="saved-card__price"><span class="price-rr"><span class="price-rr__prefix">Rs.</span> <span class="price-rr__amount">' + item.rentFormatted + '</span> <span class="price-rr__period">/month</span></span></div>' +
            '<div class="saved-card__actions">' +
              '<button type="button" class="btn-rr btn-rr-secondary btn-rr-sm saved-card__view"><i class="bi bi-eye" aria-hidden="true"></i> View Details</button>' +
              '<button type="button" class="saved-card__remove" data-listing-id="' + item.id + '"><i class="bi bi-bookmark-fill" aria-hidden="true"></i><span>Remove</span></button>' +
            '</div>' +
          '</div>';
        card.addEventListener('click', function (e) {
          if (e.target.closest('.saved-card__remove')) return;
          e.preventDefault();
          openDetail(item.id);
        });
        var rm = qs('.saved-card__remove', card);
        if (rm) rm.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleSaved(item.id); });
        grid.appendChild(card);
      });
    }

    /* --- Room Detail Modal --- */
    var modal = qs('#roomDetailModal');
    var modalContainer = modal ? qs('.rd-modal__container', modal) : null;
    var modalBody = qs('#rdModalBody');
    var galleryImages = [];
    var activeImgIndex = 0;

    function setActiveImage(index) {
      var mainImg = qs('#rdMainImg');
      var thumbsEl = qs('#rdThumbs');
      if (!mainImg || !galleryImages.length) return;
      if (index < 0) index = galleryImages.length - 1;
      if (index >= galleryImages.length) index = 0;
      activeImgIndex = index;
      mainImg.src = galleryImages[index].url;
      mainImg.alt = galleryImages[index].alt || 'Room photo';
      qsa('.rd-thumb', thumbsEl).forEach(function (t, i) {
        t.classList.toggle('is-active', i === index);
        t.setAttribute('aria-selected', String(i === index));
      });
    }

    function openDetail(id) {
      var item = listingsById[id];
      if (!item || !modal || !modalBody) return;

      galleryImages = item.gallery;
      activeImgIndex = 0;

      var thumbsHtml = galleryImages.map(function (g, i) {
        return '<button class="rd-thumb' + (i === 0 ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (i === 0) + '" data-index="' + i + '">' +
          '<img src="' + g.url + '" alt="" loading="lazy" />' +
        '</button>';
      }).join('');

      var facHtml = item.facilities.map(function (f) {
        return '<li class="rd-facility"><span class="rd-facility__icon" aria-hidden="true"><i class="bi ' + f.icon + '"></i></span><span class="rd-facility__label">' + f.label + '</span></li>';
      }).join('');

      var pillsHtml =
        '<li class="rd-detail-pill"><i class="bi bi-couch" aria-hidden="true"></i><span>' + item.furnishing + '</span></li>' +
        '<li class="rd-detail-pill"><i class="bi bi-droplet-half" aria-hidden="true"></i><span>' + item.bathrooms + '</span></li>' +
        '<li class="rd-detail-pill"><i class="bi bi-door-closed" aria-hidden="true"></i><span>' + item.bedrooms + ' bedroom' + (item.bedrooms > 1 ? 's' : '') + '</span></li>';

      modalBody.innerHTML =
        '<div class="rd-gallery">' +
          '<div class="rd-gallery__main" id="rdMainImgWrap">' +
            '<img id="rdMainImg" src="' + galleryImages[0].url + '" alt="' + galleryImages[0].alt + '" />' +
            '<div class="rd-gallery__controls">' +
              '<button class="rd-gallery__arrow rd-gallery__arrow--prev" id="rdPrev" type="button" aria-label="Previous photo"><i class="bi bi-chevron-left"></i></button>' +
              '<button class="rd-gallery__arrow rd-gallery__arrow--next" id="rdNext" type="button" aria-label="Next photo"><i class="bi bi-chevron-right"></i></button>' +
            '</div>' +
          '</div>' +
          '<div class="rd-gallery__thumbs" role="tablist" id="rdThumbs">' + thumbsHtml + '</div>' +
        '</div>' +
        '<div class="rd-panel">' +
          '<div class="rd-panel__header">' +
            '<div class="rd-header-badges">' +
              '<span class="tag-rr tag-rr-neutral rd-type-badge">' + item.typeLabel + '</span>' +
              '<span class="' + item.availabilityClass + '"><span class="tag-rr__dot" aria-hidden="true"></span>' + item.availabilityText + '</span>' +
            '</div>' +
            '<h2 class="rd-title" id="rdModalTitle">' + item.title + '</h2>' +
            '<p class="rd-location"><i class="bi bi-geo-alt-fill" aria-hidden="true"></i> <strong>' + item.neighbourhood + '</strong> <span class="rd-location__dist">' + item.distanceText + '</span></p>' +
            '<div class="rd-price-row">' +
              '<span class="price-rr price-rr--lg"><span class="price-rr__prefix">Rs.</span> <span class="price-rr__amount">' + item.rentFormatted + '</span> <span class="price-rr__period">/month</span></span>' +
              '<span class="rd-bills-note">Inclusive of standard campus utilities</span>' +
            '</div>' +
          '</div>' +
          '<section class="rd-section"><h3 class="rd-section__heading">About This Space</h3><p class="rd-description">' + item.description + '</p></section>' +
          '<section class="rd-section"><h3 class="rd-section__heading">Accommodation Highlights</h3><ul class="rd-detail-pills" role="list">' + pillsHtml + '</ul></section>' +
          '<section class="rd-section"><h3 class="rd-section__heading">Amenities &amp; Utilities</h3><ul class="rd-facilities-grid" role="list">' + facHtml + '</ul></section>' +
          '<form class="rd-inquiry-box" id="rdInquiryForm" novalidate>' +
            '<h3 class="rd-inquiry-box__title"><i class="bi bi-chat-square-text" aria-hidden="true"></i><span>Direct Inquiry to Host</span></h3>' +
            '<div class="rd-inquiry-grid">' +
              '<div class="rd-inquiry-field"><label for="rdInqName" class="rd-inquiry-label">Full Name <span class="rd-inquiry-req">*</span></label><input type="text" id="rdInqName" class="rd-inquiry-input" placeholder="e.g. Ayesha Khan" required /></div>' +
              '<div class="rd-inquiry-field"><label for="rdInqContact" class="rd-inquiry-label">Phone or Email <span class="rd-inquiry-req">*</span></label><input type="text" id="rdInqContact" class="rd-inquiry-input" placeholder="03xx-xxxxxxx or email" required /></div>' +
              '<div class="rd-inquiry-field rd-inquiry-field--full"><label for="rdInqMoveIn" class="rd-inquiry-label">Preferred Move-in (Optional)</label><input type="text" id="rdInqMoveIn" class="rd-inquiry-input" placeholder="e.g. Fall semester / Next month" /></div>' +
              '<div class="rd-inquiry-field rd-inquiry-field--full"><label for="rdInqMessage" class="rd-inquiry-label">Message <span class="rd-inquiry-req">*</span></label><textarea id="rdInqMessage" class="rd-inquiry-input rd-inquiry-textarea" rows="2" placeholder="Ask about availability or visiting hours..." required></textarea></div>' +
            '</div>' +
            '<div class="rd-inquiry-status" id="rdInquiryStatus" role="status" aria-live="polite" hidden></div>' +
          '</form>' +
          '<div class="rd-cta-block">' +
            '<button type="submit" form="rdInquiryForm" class="btn-rr btn-rr-primary rd-inquiry-btn" id="rdInquiryBtn"><i class="bi bi-chat-text" aria-hidden="true"></i><span>Send Inquiry to Host</span></button>' +
            '<button type="button" class="btn-rr btn-rr-secondary rd-save-modal-btn' + (savedIds.has(id) ? ' is-saved' : '') + '" id="rdSaveBtn" aria-pressed="' + savedIds.has(id) + '" aria-label="' + (savedIds.has(id) ? 'Remove from shortlist' : 'Save to shortlist') + '"><i class="bi ' + (savedIds.has(id) ? 'bi-bookmark-fill' : 'bi-bookmark') + '" aria-hidden="true"></i><span>' + (savedIds.has(id) ? 'Saved to Shortlist' : 'Save to Shortlist') + '</span></button>' +
          '</div>' +
        '</div>';

      qs('#rdPrev', modalBody)?.addEventListener('click', function () { setActiveImage(activeImgIndex - 1); });
      qs('#rdNext', modalBody)?.addEventListener('click', function () { setActiveImage(activeImgIndex + 1); });
      qs('#rdThumbs', modalBody)?.addEventListener('click', function (e) {
        var t = e.target.closest('.rd-thumb');
        if (t) setActiveImage(Number(t.dataset.index));
      });
      var inqForm = qs('#rdInquiryForm', modalBody);
      var inqBtn = qs('#rdInquiryBtn', modalBody);
      var inqName = qs('#rdInqName', modalBody);
      var inqContact = qs('#rdInqContact', modalBody);
      var inqMoveIn = qs('#rdInqMoveIn', modalBody);
      var inqMsg = qs('#rdInqMessage', modalBody);
      var inqStatus = qs('#rdInquiryStatus', modalBody);

      [inqName, inqContact, inqMsg].forEach(function (inp) {
        if (!inp) return;
        inp.addEventListener('input', function () {
          inp.classList.remove('is-invalid');
          inp.removeAttribute('aria-invalid');
        });
      });

      function showInqStatus(type, msg) {
        if (!inqStatus) return;
        inqStatus.hidden = false;
        inqStatus.className = 'rd-inquiry-status rd-inquiry-status--' + type;
        var icon = type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill';
        inqStatus.innerHTML = '<i class="bi ' + icon + '" aria-hidden="true"></i><span>' + msg + '</span>';
      }

      function handleInqSubmit(e) {
        if (e) e.preventDefault();
        if (!inqName || !inqContact || !inqMsg || !inqBtn) return;
        var nameVal = inqName.value.trim();
        var contactVal = inqContact.value.trim();
        var moveInVal = inqMoveIn ? inqMoveIn.value.trim() : '';
        var msgVal = inqMsg.value.trim();
        var isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactVal);
        var digits = contactVal.replace(/\D/g, '');
        var isPhone = /^\+?[\d\s\-()]{7,20}$/.test(contactVal) && digits.length >= 7;

        var firstInvalid = null;
        var err = '';
        if (nameVal.length < 2) {
          err = 'Please enter your full name (at least 2 characters).';
          inqName.classList.add('is-invalid');
          inqName.setAttribute('aria-invalid', 'true');
          firstInvalid = firstInvalid || inqName;
        }
        if (!isEmail && !isPhone) {
          if (!err) err = 'Please enter a valid phone number or email address.';
          inqContact.classList.add('is-invalid');
          inqContact.setAttribute('aria-invalid', 'true');
          firstInvalid = firstInvalid || inqContact;
        }
        if (msgVal.length < 10) {
          if (!err) err = 'Please enter a brief inquiry message (at least 10 characters).';
          inqMsg.classList.add('is-invalid');
          inqMsg.setAttribute('aria-invalid', 'true');
          firstInvalid = firstInvalid || inqMsg;
        }
        if (err) {
          showInqStatus('error', err);
          if (firstInvalid) firstInvalid.focus();
          return;
        }
        try {
          var rawInq = localStorage.getItem('rr_inquiries_v1');
          var arr = rawInq ? JSON.parse(rawInq) : [];
          if (!Array.isArray(arr)) arr = [];
          arr.unshift({
            id: 'inq-' + Date.now(),
            listingId: item.id,
            listingTitle: item.title,
            cityLabel: item.cityLabel,
            rentPKR: item.rentNum,
            senderName: nameVal,
            senderContact: contactVal,
            moveInDate: moveInVal,
            message: msgVal,
            createdAt: new Date().toISOString(),
            status: 'sent'
          });
          localStorage.setItem('rr_inquiries_v1', JSON.stringify(arr));
        } catch (storageErr) {
          showInqStatus('error', 'Unable to save inquiry locally. Please check browser storage settings.');
          return;
        }
        showInqStatus('success', 'Inquiry sent for "' + item.title + '"! Your message has been saved for the host.');
        inqMsg.value = '';
        if (inqMoveIn) inqMoveIn.value = '';
        inqBtn.innerHTML = '<i class="bi bi-check-circle-fill" aria-hidden="true"></i><span>Inquiry Sent!</span>';
        inqBtn.classList.add('is-sent');
        inqBtn.disabled = true;
        setTimeout(function () {
          if (!qs('#rdInquiryBtn')) return;
          inqBtn.innerHTML = '<i class="bi bi-chat-text" aria-hidden="true"></i><span>Send Another Inquiry</span>';
          inqBtn.classList.remove('is-sent');
          inqBtn.disabled = false;
        }, 2400);
      }

      if (inqForm) inqForm.addEventListener('submit', handleInqSubmit);
      if (inqBtn) inqBtn.addEventListener('click', function (e) { e.preventDefault(); handleInqSubmit(e); });
      var saveBtn = qs('#rdSaveBtn', modalBody);
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          var nowSaved = toggleSaved(id);
          saveBtn.setAttribute('aria-pressed', String(nowSaved));
          saveBtn.setAttribute('aria-label', nowSaved ? 'Remove from shortlist' : 'Save to shortlist');
          saveBtn.classList.toggle('is-saved', nowSaved);
          saveBtn.innerHTML = nowSaved
            ? '<i class="bi bi-bookmark-fill" aria-hidden="true"></i><span>Saved to Shortlist</span>'
            : '<i class="bi bi-bookmark" aria-hidden="true"></i><span>Save to Shortlist</span>';
        });
      }

      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
      modal.classList.add('is-open');
      document.body.classList.add('modal-open');
      if (modalContainer) {
        modalContainer.style.opacity = '1';
        modalContainer.style.transform = 'none';
      }
    }

    function closeDetail() {
      if (!modal) return;
      modal.classList.remove('is-open');
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      if (modalBody) modalBody.innerHTML = '';
    }

    qs('#rdClose')?.addEventListener('click', closeDetail);
    qs('#rdBackdrop')?.addEventListener('click', closeDetail);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal && modal.classList.contains('is-open')) closeDetail();
    });

    /* --- Wire each listing card & bookmark independently --- */
    listingItems.forEach(function (item) {
      item.el.addEventListener('click', function (e) {
        if (e.target.closest('.listing-card__save')) return;
        e.preventDefault();
        openDetail(item.id);
      });
      var cta = qs('.listing-card__cta', item.el);
      if (cta) {
        cta.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          openDetail(item.id);
        });
      }
      var saveBtn = qs('.listing-card__save', item.el);
      if (saveBtn) {
        saveBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          toggleSaved(item.id);
        });
      }
    });

    /* --- Saved Rooms Panel --- */
    qsa('[data-action="show-saved"]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        var panel = qs('#savedRoomsPanel');
        if (!panel) return;
        panel.hidden = false;
        panel.setAttribute('aria-hidden', 'false');
        renderSavedPanel();
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    qs('#savedRoomsClose')?.addEventListener('click', function () {
      var panel = qs('#savedRoomsPanel');
      if (!panel) return;
      panel.hidden = true;
      panel.setAttribute('aria-hidden', 'true');
    });

    /* --- City & Filter Controls --- */
    var filterState = { city: '', type: '', maxRent: Infinity, quiet: false, smoker: false, sort: 'default' };
    var gridEl = qs('#listingGrid');

    function applyFiltersAndRender() {
      var matched = listingItems.filter(function (it) {
        if (filterState.city && it.city !== filterState.city) return false;
        if (filterState.type && it.propertyType !== filterState.type) return false;
        if (filterState.maxRent !== Infinity && it.rentNum > filterState.maxRent) return false;
        if (filterState.quiet && it.lifestyle.indexOf('quiet-hours') === -1) return false;
        if (filterState.smoker && it.lifestyle.indexOf('non-smoker') === -1) return false;
        return true;
      });
      if (filterState.sort === 'rent-asc') matched.sort(function (a, b) { return a.rentNum - b.rentNum; });
      else if (filterState.sort === 'rent-desc') matched.sort(function (a, b) { return b.rentNum - a.rentNum; });
      else if (filterState.sort === 'newest') matched.sort(function (a, b) { return b.order - a.order; });
      else matched.sort(function (a, b) { return a.order - b.order; });

      var matchedSet = new Set(matched.map(function (m) { return m.id; }));
      listingItems.forEach(function (it) {
        it.el.classList.toggle('is-hidden', !matchedSet.has(it.id));
        it.el.style.opacity = '1';
      });
      if (gridEl) {
        matched.forEach(function (it) { gridEl.appendChild(it.el); });
      }
      var countEl = qs('#resultsCount');
      if (countEl) {
        countEl.textContent = matched.length === 0
          ? 'No rooms match your filters'
          : matched.length + ' room' + (matched.length !== 1 ? 's' : '') + ' available';
      }
      var heroCity = qs('#searchCity');
      var fbCity = qs('#fbCity');
      if (heroCity) heroCity.value = filterState.city;
      if (fbCity) fbCity.value = filterState.city;
      qsa('.filter-chip').forEach(function (chip) {
        var c = normalizeCity(chip.dataset.filter);
        var act = !filterState.city ? !c : c === filterState.city;
        chip.classList.toggle('is-active', act);
        chip.setAttribute('aria-pressed', String(act));
      });
    }

    function onHeroExplore(e) {
      if (e) e.preventDefault();
      var heroCity = qs('#searchCity');
      var heroType = qs('#searchType');
      var heroBudget = qs('#searchBudget');
      var heroQuiet = qs('#prefQuiet');
      var heroSmoke = qs('#prefNonSmoker');
      filterState.city = normalizeCity(heroCity ? heroCity.value : '');
      filterState.type = heroType ? heroType.value : '';
      filterState.maxRent = heroBudget && heroBudget.value ? Number(heroBudget.value) : Infinity;
      filterState.quiet = !!(heroQuiet && heroQuiet.checked);
      filterState.smoker = !!(heroSmoke && heroSmoke.checked);
      applyFiltersAndRender();
      var target = qs('#resultsBar') || qs('#featured') || qs('#listingGrid');
      if (target) {
        var navH = qs('#rr-navbar') ? qs('#rr-navbar').offsetHeight : 72;
        var top = target.getBoundingClientRect().top + window.scrollY - navH - 16;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    }

    qs('#searchForm')?.addEventListener('submit', onHeroExplore);
    qs('.search-panel__submit')?.addEventListener('click', onHeroExplore);
    qs('#filterChips')?.addEventListener('click', function (e) {
      var chip = e.target.closest('.filter-chip');
      if (!chip) return;
      filterState.city = normalizeCity(chip.dataset.filter);
      applyFiltersAndRender();
    });
    qs('#filterBar')?.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === 'fbCity') filterState.city = normalizeCity(t.value);
      if (t.id === 'fbType') filterState.type = t.value;
      if (t.id === 'fbMaxRent') filterState.maxRent = t.value ? Number(t.value) : Infinity;
      if (t.id === 'fbQuiet') filterState.quiet = t.checked;
      if (t.id === 'fbNonSmoker') filterState.smoker = t.checked;
      applyFiltersAndRender();
    });
    qs('#sortSelect')?.addEventListener('change', function (e) {
      filterState.sort = e.target.value;
      applyFiltersAndRender();
    });

    syncSavedUI();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFileFallback);
  } else {
    initFileFallback();
  }
})();
