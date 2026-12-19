/**
 * RoomRent — Search, Filter & Sort Engine
 * Premium Editorial Real Estate Edition
 *
 * Exports:
 *   initSearch()          — call once; wires hero form + filter bar + sort
 *   getCurrentResults()   — returns the current filtered/sorted array
 */

import { DEMO_LISTINGS, formatPKR, getListingRent } from './listings-data.js';
import { renderListings } from './listings-render.js';
import { refreshScrollTrigger } from './animations.js';

/* ----------------------------------------------------------------
   Utilities
---------------------------------------------------------------- */
const qs  = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ----------------------------------------------------------------
   Filter state
---------------------------------------------------------------- */
const state = {
  city:         '',        // city slug or ''
  type:         '',        // propertyType slug or ''
  minRent:      0,         // number, 0 = no minimum
  maxRent:      Infinity,  // number
  quietHours:   false,
  nonSmoker:    false,
  sort:         'default', // 'default' | 'rent-asc' | 'rent-desc'
};

let currentResults = [];

export function getCurrentResults() { return currentResults; }

/* ----------------------------------------------------------------
   City normalization & matching helpers
---------------------------------------------------------------- */
const CANONICAL_CITIES = ['peshawar', 'islamabad', 'lahore', 'karachi'];

function normalizeCityValue(value) {
  if (value === null || value === undefined) return '';
  const raw = String(value).trim().toLowerCase();
  if (!raw || raw === 'all' || /^(all|any)\b/.test(raw)) {
    return '';
  }

  for (const city of CANONICAL_CITIES) {
    if (raw === city || raw.includes(city)) {
      return city;
    }
  }

  return raw;
}

function matchesCityFilter(listing, selectedCity) {
  const targetCity = normalizeCityValue(selectedCity);
  if (!targetCity) return true;

  const candidates = [
    listing?.city,
    listing?.cityLabel,
    listing?.location,
  ]
    .map(normalizeCityValue)
    .filter(Boolean);

  return candidates.includes(targetCity);
}

/* ----------------------------------------------------------------
   Core filter function — pure
---------------------------------------------------------------- */
function applyFilters(listings) {
  return listings.filter(l => {
    const rent = getListingRent(l);
    if (!matchesCityFilter(l, state.city))                        return false;
    if (state.type       && l.propertyType !== state.type)        return false;
    if (state.minRent    && rent            < state.minRent)      return false;
    if (state.maxRent !== Infinity && rent  > state.maxRent)      return false;
    if (state.quietHours && !l.lifestyle?.includes('quiet-hours')) return false;
    if (state.nonSmoker  && !l.lifestyle?.includes('non-smoker'))  return false;
    return true;
  });
}

function getListingRecencyKey(listing, fallbackIndex) {
  if (listing?.createdAt) {
    const ts = Date.parse(listing.createdAt);
    if (!Number.isNaN(ts)) return ts;
  }
  const match = String(listing?.id || '').match(/(\d+)/);
  return match ? Number(match[1]) : fallbackIndex;
}

/* ----------------------------------------------------------------
   Core sort function — pure
---------------------------------------------------------------- */
function applySort(listings) {
  const sorted = [...listings];
  if (state.sort === 'rent-asc')  sorted.sort((a, b) => getListingRent(a) - getListingRent(b));
  if (state.sort === 'rent-desc') sorted.sort((a, b) => getListingRent(b) - getListingRent(a));
  if (state.sort === 'newest') {
    const indexMap = new Map(listings.map((item, idx) => [item, idx]));
    sorted.sort((a, b) => getListingRecencyKey(b, indexMap.get(b)) - getListingRecencyKey(a, indexMap.get(a)));
  }
  return sorted;
}

/* ----------------------------------------------------------------
   Run pipeline and update the DOM
---------------------------------------------------------------- */
function runAndRender({ immediate = false, skipScrollRefresh = false } = {}) {
  const gridEl = qs('#listingGrid');
  if (!gridEl) return;

  if (typeof window === 'undefined' || !Array.isArray(window.__RR_LIVE_LISTINGS__)) {
    const countEl = qs('#resultsCount');
    if (countEl) countEl.textContent = 'Loading accommodations…';
    return;
  }

  const sourceListings = window.__RR_LIVE_LISTINGS__;
  currentResults = applySort(applyFilters(sourceListings));

  renderListings(currentResults, gridEl, { immediate });
  updateResultsBar(currentResults.length);
  updateActivePills();
  updateClearBtn();
  if (!skipScrollRefresh) {
    refreshScrollTrigger();
  }

  // Announce to screen readers
  const liveEl = qs('#filterLiveRegion');
  if (liveEl) {
    const n = currentResults.length;
    liveEl.textContent = `${n} room${n !== 1 ? 's' : ''} found`;
  }
}

/* ----------------------------------------------------------------
   Results bar
---------------------------------------------------------------- */
function updateResultsBar(count) {
  const countEl = qs('#resultsCount');
  if (countEl) {
    countEl.textContent = count === 0
      ? 'No rooms match your filters'
      : `${count} room${count !== 1 ? 's' : ''} available`;
  }
}

/* ----------------------------------------------------------------
   Active filter pills
---------------------------------------------------------------- */
const TYPE_LABELS = {
  'room':        'Private Room',
  'shared-room': 'Shared Room',
  'hostel':      'Hostel',
  'apartment':   'Shared Flat',
  'studio':      'Studio',
};

const PILL_CONFIG = {
  city:       (v) => v ? `City: ${v.charAt(0).toUpperCase() + v.slice(1)}` : null,
  type:       (v) => v ? `Type: ${TYPE_LABELS[v] || v}` : null,
  minRent:    (v) => v > 0 ? `Min: Rs. ${formatPKR(v)}` : null,
  maxRent:    (v) => v !== Infinity ? `Max: Rs. ${formatPKR(v)}` : null,
  quietHours: (v) => v ? 'Quiet hours' : null,
  nonSmoker:  (v) => v ? 'Non-smoker' : null,
};

function updateActivePills() {
  const container = qs('#activePills');
  if (!container) return;
  container.innerHTML = '';

  let hasAny = false;
  Object.entries(PILL_CONFIG).forEach(([key, labelFn]) => {
    const label = labelFn(state[key]);
    if (!label) return;
    hasAny = true;

    const pill = document.createElement('button');
    pill.type      = 'button';
    pill.className = 'active-filter-pill';
    pill.setAttribute('aria-label', `Remove filter: ${label}`);
    pill.innerHTML = `<span>${label}</span> <i class="bi bi-x" aria-hidden="true"></i>`;

    pill.addEventListener('click', () => {
      clearSingleFilter(key);
      syncControlsToState();
      runAndRender({ immediate: true });
    });

    container.appendChild(pill);
  });

  container.hidden = !hasAny;
}

function clearSingleFilter(key) {
  if (key === 'city')       state.city       = '';
  if (key === 'type')       state.type       = '';
  if (key === 'minRent')    state.minRent    = 0;
  if (key === 'maxRent')    state.maxRent    = Infinity;
  if (key === 'quietHours') state.quietHours = false;
  if (key === 'nonSmoker')  state.nonSmoker  = false;
}

function clearAllFilters() {
  state.city       = '';
  state.type       = '';
  state.minRent    = 0;
  state.maxRent    = Infinity;
  state.quietHours = false;
  state.nonSmoker  = false;
  state.sort       = 'default';
  syncControlsToState();
  runAndRender({ immediate: true });
}

function updateClearBtn() {
  const btn = qs('#clearAllFilters');
  if (!btn) return;
  const hasFilter = state.city || state.type || state.minRent > 0
    || state.maxRent !== Infinity || state.quietHours || state.nonSmoker;
  btn.hidden = !hasFilter;
}

function syncSelectCityValue(selectEl, normalizedCity) {
  if (!selectEl) return;
  const options = [...(selectEl.options || [])];
  if (!normalizedCity) {
    const allOpt = options.find(opt => normalizeCityValue(opt.value || opt.textContent) === '');
    selectEl.value = allOpt ? allOpt.value : '';
    return;
  }
  const match = options.find(opt => normalizeCityValue(opt.value || opt.textContent) === normalizedCity);
  selectEl.value = match ? match.value : normalizedCity;
}

function syncControlsToState() {
  const normalizedCity = normalizeCityValue(state.city);

  // Hero search form
  const heroCity   = qs('#searchCity');
  const heroType   = qs('#searchType');
  const heroBudget = qs('#searchBudget');
  syncSelectCityValue(heroCity, normalizedCity);
  if (heroType)   heroType.value   = state.type;
  if (heroBudget) heroBudget.value = state.maxRent === Infinity ? '' : String(state.maxRent);

  const heroQuiet  = qs('#prefQuiet');
  const heroSmoke  = qs('#prefNonSmoker');
  if (heroQuiet)  heroQuiet.checked  = state.quietHours;
  if (heroSmoke)  heroSmoke.checked  = state.nonSmoker;

  // Filter bar
  const fbCity     = qs('#fbCity');
  const fbType     = qs('#fbType');
  const fbMinRent  = qs('#fbMinRent');
  const fbMaxRent  = qs('#fbMaxRent');
  const fbQuiet    = qs('#fbQuiet');
  const fbSmoke    = qs('#fbNonSmoker');
  const fbSort     = qs('#sortSelect');

  syncSelectCityValue(fbCity, normalizedCity);
  if (fbType)    fbType.value    = state.type;
  if (fbMinRent) fbMinRent.value = state.minRent > 0 ? String(state.minRent) : '';
  if (fbMaxRent) fbMaxRent.value = state.maxRent !== Infinity ? String(state.maxRent) : '';
  if (fbQuiet)   fbQuiet.checked = state.quietHours;
  if (fbSmoke)   fbSmoke.checked = state.nonSmoker;
  if (fbSort)    fbSort.value    = state.sort;

  // City filter chips
  qsa('.filter-chip').forEach(chip => {
    const filterVal = normalizeCityValue(chip.dataset.filter);
    const matches   = !normalizedCity ? !filterVal : filterVal === normalizedCity;
    chip.classList.toggle('is-active', matches);
    chip.setAttribute('aria-pressed', String(matches));
  });
}

function applyHeroSearchAndScroll() {
  const form = qs('#searchForm');
  const citySelect  = qs('#searchCity', form) || qs('#searchCity');
  const selectedOpt = citySelect?.options?.[citySelect.selectedIndex];
  const rawCityVal  = citySelect?.value || selectedOpt?.textContent || '';

  const typeVal   = (qs('#searchType', form) || qs('#searchType'))?.value || '';
  const budgetVal = (qs('#searchBudget', form) || qs('#searchBudget'))?.value || '';
  const quietVal  = (qs('#prefQuiet', form) || qs('#prefQuiet'))?.checked ?? false;
  const smokeVal  = (qs('#prefNonSmoker', form) || qs('#prefNonSmoker'))?.checked ?? false;

  state.city       = normalizeCityValue(rawCityVal);
  state.type       = typeVal;
  state.maxRent    = budgetVal ? Number(budgetVal) : Infinity;
  state.quietHours = quietVal;
  state.nonSmoker  = smokeVal;

  syncControlsToState();
  runAndRender({ immediate: true, skipScrollRefresh: true });

  // Smooth scroll to the filtered listings results
  const resultsTarget = qs('#resultsBar') || qs('#featured') || qs('#listingGrid');
  if (resultsTarget) {
    const navH = qs('#rr-navbar')?.offsetHeight || 72;
    const top  = resultsTarget.getBoundingClientRect().top + window.scrollY - navH - 16;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }
}

function wireHeroForm() {
  const form = qs('#searchForm');
  const exploreBtn = qs('.search-panel__submit', form || document) || qs('.search-panel__submit');

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      applyHeroSearchAndScroll();
    });
  }

  if (exploreBtn) {
    exploreBtn.addEventListener('click', (e) => {
      e.preventDefault();
      applyHeroSearchAndScroll();
    });
  }
}

function wireFilterBar() {
  const bar = qs('#filterBar');
  if (!bar) return;

  bar.addEventListener('change', (e) => {
    const target = e.target;
    const id     = target.id;

    if (id === 'fbCity')     { state.city       = normalizeCityValue(target.value); syncControlsToState(); }
    if (id === 'fbType')     { state.type       = target.value; syncControlsToState(); }
    if (id === 'fbMinRent')  { state.minRent    = target.value ? Number(target.value) : 0; }
    if (id === 'fbMaxRent')  { state.maxRent    = target.value ? Number(target.value) : Infinity; }
    if (id === 'fbQuiet')    { state.quietHours = target.checked; }
    if (id === 'fbNonSmoker'){ state.nonSmoker  = target.checked; }
    if (id === 'sortSelect') { state.sort       = target.value; }

    runAndRender({ immediate: true });
  });
}

function wireCityChips() {
  const chipsEl = qs('#filterChips');
  if (!chipsEl) return;

  chipsEl.addEventListener('click', (e) => {
    const chip = e.target.closest('.filter-chip');
    if (!chip) return;

    state.city = normalizeCityValue(chip.dataset.filter);
    syncControlsToState();
    runAndRender({ immediate: true });
  });
}

function wireSortSelect() {
  const sortEl = qs('#sortSelect');
  if (!sortEl || sortEl.dataset.sortWired === 'true') return;
  sortEl.dataset.sortWired = 'true';

  sortEl.addEventListener('change', (e) => {
    state.sort = e.target.value || 'default';
    runAndRender({ immediate: true });
  });
}
function wireClearAll() {
  const btn = qs('#clearAllFilters');
  if (btn) btn.addEventListener('click', clearAllFilters);

  window.addEventListener('rr:reset-filters', () => {
    clearAllFilters();
  });
}

function buildFilterBar() {
  const section = qs('#featured .container-rr');
  if (!section || qs('#filterBar')) return;

  const chipsDiv = qs('#filterChips', section);

  const bar = document.createElement('div');
  bar.id        = 'filterBar';
  bar.className = 'filter-bar';
  bar.setAttribute('role', 'search');
  bar.setAttribute('aria-label', 'Advanced accommodation filters');

  bar.innerHTML = `
    <div class="filter-bar__row">

      <!-- City -->
      <div class="filter-bar__field">
        <label for="fbCity" class="filter-bar__label">
          <i class="bi bi-geo-alt" aria-hidden="true"></i> City
        </label>
        <select id="fbCity" class="input-rr filter-bar__select" aria-label="Filter by city">
          <option value="">All academic hubs</option>
          <option value="peshawar">Peshawar (UoP, UET Peshawar, KMU)</option>
          <option value="islamabad">Islamabad (NUST, FAST, COMSATS, IIUI)</option>
          <option value="lahore">Lahore (LUMS, UET, FCCU, PU, UCP)</option>
          <option value="karachi">Karachi (KU, NED, IBA, SZABIST)</option>
        </select>
      </div>

      <!-- Room type -->
      <div class="filter-bar__field">
        <label for="fbType" class="filter-bar__label">
          <i class="bi bi-building" aria-hidden="true"></i> Type
        </label>
        <select id="fbType" class="input-rr filter-bar__select" aria-label="Filter by room type">
          <option value="">Any type</option>
          <option value="room">Private Room</option>
          <option value="shared-room">Shared Room</option>
          <option value="hostel">Hostel</option>
          <option value="apartment">Shared Flat</option>
          <option value="studio">Studio</option>
        </select>
      </div>

      <!-- Min rent -->
      <div class="filter-bar__field">
        <label for="fbMinRent" class="filter-bar__label">
          <i class="bi bi-arrow-down-circle" aria-hidden="true"></i> Min rent
        </label>
        <select id="fbMinRent" class="input-rr filter-bar__select" aria-label="Minimum monthly rent">
          <option value="">No minimum</option>
          <option value="5000">Rs. 5,000+</option>
          <option value="8000">Rs. 8,000+</option>
          <option value="12000">Rs. 12,000+</option>
          <option value="18000">Rs. 18,000+</option>
        </select>
      </div>

      <!-- Max rent -->
      <div class="filter-bar__field">
        <label for="fbMaxRent" class="filter-bar__label">
          <i class="bi bi-arrow-up-circle" aria-hidden="true"></i> Max rent
        </label>
        <select id="fbMaxRent" class="input-rr filter-bar__select" aria-label="Maximum monthly rent">
          <option value="">Any budget</option>
          <option value="8000">Up to Rs. 8,000</option>
          <option value="12000">Up to Rs. 12,000</option>
          <option value="18000">Up to Rs. 18,000</option>
          <option value="25000">Up to Rs. 25,000</option>
          <option value="40000">Up to Rs. 40,000</option>
        </select>
      </div>

      <!-- Lifestyle toggles -->
      <div class="filter-bar__field filter-bar__field--toggles">
        <span class="filter-bar__label">Living Preferences</span>
        <div class="filter-bar__toggles">
          <label class="search-pref-toggle filter-bar__toggle" for="fbQuiet">
            <input type="checkbox" id="fbQuiet" class="search-pref-toggle__input" />
            <span class="search-pref-toggle__track" aria-hidden="true"></span>
            <span class="search-pref-toggle__label">
              <i class="bi bi-moon-stars" aria-hidden="true"></i> Quiet hours
            </span>
          </label>
          <label class="search-pref-toggle filter-bar__toggle" for="fbNonSmoker">
            <input type="checkbox" id="fbNonSmoker" class="search-pref-toggle__input" />
            <span class="search-pref-toggle__track" aria-hidden="true"></span>
            <span class="search-pref-toggle__label">
              <i class="bi bi-wind" aria-hidden="true"></i> Non-smoker
            </span>
          </label>
        </div>
      </div>

    </div>
  `;

  if (chipsDiv) {
    section.insertBefore(bar, chipsDiv);
  } else {
    section.appendChild(bar);
  }
}

function buildResultsBar() {
  const gridEl = qs('#listingGrid');
  if (!gridEl || qs('#resultsBar')) return;

  const bar = document.createElement('div');
  bar.id        = 'resultsBar';
  bar.className = 'results-bar';
  bar.setAttribute('aria-live', 'polite');
  bar.setAttribute('aria-atomic', 'false');

  bar.innerHTML = `
    <div class="results-bar__left">
      <span id="resultsCount" class="results-bar__count" aria-live="polite" aria-atomic="true">
        Loading accommodations…
      </span>
      <div id="activePills" class="active-pills" aria-label="Active filters" hidden></div>
      <button
        type="button"
        id="clearAllFilters"
        class="results-bar__clear"
        aria-label="Clear all filters"
        hidden
      >
        <i class="bi bi-x-circle" aria-hidden="true"></i> Clear all
      </button>
    </div>
    <div class="results-bar__right">
      <label for="sortSelect" class="results-bar__sort-label">
        <i class="bi bi-arrow-down-up" aria-hidden="true"></i>
        <span>Sort by</span>
      </label>
      <select id="sortSelect" class="input-rr results-bar__sort-select" aria-label="Sort listings">
        <option value="default">Featured</option>
        <option value="rent-asc">Price: Low to High</option>
        <option value="rent-desc">Price: High to Low</option>
        <option value="newest">Newest First</option>
      </select>
    </div>
  `;

  gridEl.parentNode.insertBefore(bar, gridEl);
}

export function initSearch() {
  buildFilterBar();
  buildResultsBar();
  wireHeroForm();
  wireFilterBar();
  wireSortSelect();
  wireCityChips();
  wireClearAll();

  window.addEventListener('rr:listings-loaded', () => {
    runAndRender({ immediate: true });
  });

  runAndRender();
}
