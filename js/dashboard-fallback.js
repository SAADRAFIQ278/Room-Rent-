/**
 * RoomRent — Classic Script Fallback for dashboard.html and seller.html on file://
 * Runs ONLY when ES module scripts are blocked (window.__RR_DASH_READY is falsy).
 */
(function () {
  'use strict';

  function initDashFallback() {
    if (window.__RR_DASH_READY) return;

    var qs = function (sel, root) { return (root || document).querySelector(sel); };
    var qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

    var SESSION_KEY = 'rr_auth_user_v1';
    var PROFILE_KEY = 'rr_profile_v1';
    var MODE_KEY    = 'rr_mode_v1';
    var SAVED_KEY   = 'rr_saved_ids_v1';
    var INQ_KEY     = 'rr_inquiries_v1';
    var THEME_KEY   = 'rr_dash_theme_v1';

    function lsRead(k, fb) {
      try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? fb : v; } catch (e) { return fb; }
    }
    function lsWrite(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
    }

    // Theme toggle (Light / Dark)
    var themeBtn = qs('#dashThemeToggle');
    function applyTheme(theme) {
      var isDark = theme === 'dark';
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
      document.body.setAttribute('data-theme', isDark ? 'dark' : 'light');
      if (themeBtn) {
        themeBtn.setAttribute('aria-pressed', String(isDark));
        themeBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        themeBtn.innerHTML = isDark
          ? '<i class="bi bi-sun-fill" aria-hidden="true"></i><span class="dash-theme-btn__label">Light</span>'
          : '<i class="bi bi-moon-stars" aria-hidden="true"></i><span class="dash-theme-btn__label">Dark</span>';
      }
    }
    var savedTheme = 'light';
    try { if (localStorage.getItem(THEME_KEY) === 'dark') savedTheme = 'dark'; } catch (e) {}
    applyTheme(savedTheme);
    themeBtn?.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      applyTheme(next);
    });

    // Require authenticated Supabase user session & role authorization
    var user = lsRead(SESSION_KEY, null);
    if (!user || !user.id || user.provider !== 'supabase') {
      window.location.replace('auth.html');
      return;
    }
    var curPath = window.location.pathname.toLowerCase();
    if (curPath.indexOf('seller.html') !== -1 && user.role !== 'host' && user.role !== 'admin') {
      window.location.replace(user.role === 'admin' ? 'admin.html' : 'dashboard.html');
      return;
    }
    if (curPath.indexOf('dashboard.html') !== -1 && user.role === 'host') {
      window.location.replace('seller.html');
      return;
    }

    // Profile preserving current account
    var storedProf = lsRead(PROFILE_KEY, {});
    var sameAcc = !storedProf.email || storedProf.email.toLowerCase() === (user.email || '').toLowerCase();
    var displayName = (sameAcc && storedProf.name) ? storedProf.name : (user.name || 'Demo Student');
    var displayEmail = user.email || storedProf.email || '';
    var initials = displayName.trim().split(/\s+/).map(function (w) { return w[0] || ''; }).join('').slice(0, 2).toUpperCase() || '?';

    if (qs('#sidebarProfileName')) qs('#sidebarProfileName').textContent = displayName;
    if (qs('#sidebarProfileEmail')) qs('#sidebarProfileEmail').textContent = displayEmail;
    if (qs('#sidebarProfileAvatar')) qs('#sidebarProfileAvatar').textContent = initials;
    if (qs('#dashWelcomeTitle')) qs('#dashWelcomeTitle').textContent = 'Good to see you, ' + displayName.split(' ')[0];
    if (qs('#dashFooterYear')) qs('#dashFooterYear').textContent = String(new Date().getFullYear());

    // Mode switching
    var path = window.location.pathname.toLowerCase();
    var isSellerPg = path.indexOf('seller.html') !== -1;
    var isBuyerPg  = path.indexOf('dashboard.html') !== -1;
    var pageMode   = isSellerPg ? 'seller' : 'buyer';
    lsWrite(MODE_KEY, pageMode);

    function applyMode(m) {
      qsa('[data-mode-btn]').forEach(function (btn) {
        var act = btn.dataset.modeBtn === m;
        btn.classList.toggle('is-active', act);
        btn.setAttribute('aria-pressed', String(act));
      });
      var ind = qs('#modeIndicator');
      if (ind) {
        ind.className = 'mode-indicator mode-indicator--' + m;
        ind.textContent = m === 'buyer' ? 'Student Mode' : 'Host Mode';
      }
      document.body.classList.toggle('mode-buyer', m === 'buyer');
      document.body.classList.toggle('dash-buyer', m === 'buyer');
      document.body.classList.toggle('mode-seller', m === 'seller');
      document.body.classList.toggle('dash-seller', m === 'seller');
    }
    applyMode(pageMode);

    qsa('[data-mode-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetMode = btn.dataset.modeBtn === 'seller' ? 'seller' : 'buyer';
        lsWrite(MODE_KEY, targetMode);
        applyMode(targetMode);
        if (targetMode === 'seller' && !isSellerPg) window.location.href = 'seller.html';
        if (targetMode === 'buyer' && !isBuyerPg) window.location.href = 'dashboard.html';
      });
    });

    // Sign out -> clear Supabase + cached session & redirect to auth.html
    qsa('[data-action="logout"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        try {
          localStorage.removeItem(SESSION_KEY);
          localStorage.removeItem(PROFILE_KEY);
          Object.keys(localStorage).forEach(function (k) {
            if (/^sb-.*-auth-token$/.test(k)) localStorage.removeItem(k);
          });
        } catch (e) {}
        window.location.href = 'auth.html';
      });
    });

    // Collapsible mobile sidebar
    var toggleBtn = qs('#dashSidebarToggle');
    var closeBtn  = qs('#dashSidebarClose');
    var sidebar   = qs('#dashSidebar');
    var overlay   = qs('#dashOverlay');
    function openSidebar() {
      if (!sidebar) return;
      sidebar.classList.add('is-open');
      if (overlay) { overlay.classList.add('is-visible'); overlay.hidden = false; }
      toggleBtn?.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    }
    function closeSidebar() {
      if (!sidebar) return;
      sidebar.classList.remove('is-open');
      if (overlay) { overlay.classList.remove('is-visible'); setTimeout(function () { overlay.hidden = true; }, 350); }
      toggleBtn?.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }
    toggleBtn?.addEventListener('click', function () {
      sidebar && sidebar.classList.contains('is-open') ? closeSidebar() : openSidebar();
    });
    closeBtn?.addEventListener('click', closeSidebar);
    overlay?.addEventListener('click', closeSidebar);
    qsa('.dash-nav__item', sidebar).forEach(function (a) {
      a.addEventListener('click', function () {
        if (window.innerWidth <= 991 && sidebar && sidebar.classList.contains('is-open')) closeSidebar();
      });
    });

    // Saved & inquiries summary on buyer dashboard
    if (isBuyerPg) {
      var savedIds = lsRead(SAVED_KEY, []);
      if (qs('#statSaved')) qs('#statSaved').textContent = String(Array.isArray(savedIds) ? savedIds.length : 0);
      var inqs = lsRead(INQ_KEY, []);
      if (qs('#statInquiries')) qs('#statInquiries').textContent = String(Array.isArray(inqs) && inqs.length > 0 ? inqs.length : 1);
      var savedEl = qs('#savedMiniList');
      if (savedEl && (!Array.isArray(savedIds) || savedIds.length === 0)) {
        savedEl.innerHTML = '<div class="dash-empty"><i class="bi bi-bookmark" aria-hidden="true"></i><p class="dash-empty__title">No saved accommodations yet</p><p class="dash-empty__text">Explore campus rooms, hostels, and flats to build your shortlist.</p><a href="index.html#featured" class="btn-rr btn-rr-primary btn-rr-sm" style="margin-top:var(--space-2)"><i class="bi bi-compass" aria-hidden="true"></i> Browse Rooms</a></div>';
      }
      var recEl = qs('#recentList');
      if (recEl) {
        recEl.innerHTML = '<div class="dash-empty"><i class="bi bi-clock-history" aria-hidden="true"></i><p class="dash-empty__title">No browsing history</p><p class="dash-empty__text">Accommodations you inspect on RoomRent will appear here for quick access.</p></div>';
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDashFallback);
  } else {
    initDashFallback();
  }
})();
