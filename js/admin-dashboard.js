/**
 * RoomRent — Admin Console Controller (Demo Data)
 * Frontend-only administration console stored in browser localStorage.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'rr_admin_state_v1';
  var THEME_KEY = 'rr_theme_v1';
  var DASH_THEME_KEY = 'rr_dash_theme_v1';

  var sbState = {
    configured: false,
    liveMode: false,
    url: '',
    anonKey: '',
    accessToken: '',
    adminProfile: null
  };

  var SECTION_TITLES = {
    overview: 'Overview',
    users: 'User Management',
    listings: 'Room Management',
    reports: 'Reports & Complaints',
    verification: 'Verification Requests',
    settings: 'Admin Settings'
  };

  function getDefaultState() {
    return {
      activeSection: 'overview',
      settings: {
        manualApproval: true,
        autoHighlightReports: true,
        requireCampusId: true
      },
      users: [
        { id: 'u-101', name: 'Zainab Afridi', email: 'zainab.afridi@uetpeshawar.edu.pk', role: 'student', city: 'Peshawar', hub: 'UET Peshawar', verified: 'verified', status: 'active', joined: '2026-10-12' },
        { id: 'u-102', name: 'Hamza Khattak', email: 'hamza.k@nust.edu.pk', role: 'student', city: 'Islamabad', hub: 'NUST H-12', verified: 'pending', status: 'pending', joined: '2026-11-28' },
        { id: 'u-103', name: 'Tariq Mahmood Properties', email: 'tariq.hosts@roomrent-demo.pk', role: 'host', city: 'Peshawar', hub: 'University Town', verified: 'verified', status: 'active', joined: '2026-09-04' },
        { id: 'u-104', name: 'Sanaullah Qureshi', email: 'sana.qureshi@lums.edu.pk', role: 'student', city: 'Lahore', hub: 'LUMS DHA', verified: 'verified', status: 'active', joined: '2026-10-29' },
        { id: 'u-105', name: 'Farhan Raza Hostels', email: 'farhan.residences@roomrent-demo.pk', role: 'host', city: 'Islamabad', hub: 'Sector G-11', verified: 'pending', status: 'pending', joined: '2026-12-01' },
        { id: 'u-106', name: 'Mahira Siddiqui', email: 'mahira.s@iba.edu.pk', role: 'student', city: 'Karachi', hub: 'IBA Main Campus', verified: 'verified', status: 'active', joined: '2026-11-15' },
        { id: 'u-107', name: 'Bilal Residency Group', email: 'bilal.residency@roomrent-demo.pk', role: 'host', city: 'Lahore', hub: 'Johar Town', verified: 'unverified', status: 'suspended', joined: '2026-08-19' }
      ],
      listings: [
        {
          id: 'rm-201',
          title: 'Sunlit Single Studio near UET Gate 2',
          city: 'Peshawar',
          area: 'University Town',
          distance: '4 min walk to UET Peshawar',
          host: 'Tariq Mahmood Properties',
          rent: 24000,
          type: 'Private Studio',
          image: 'images/listings/room-1.jpg',
          status: 'pending',
          submitted: '2026-12-10',
          description: 'Furnished single-occupancy studio with dedicated study desk, solar UPS backup, attached bathroom, and quiet evening hours.'
        },
        {
          id: 'rm-202',
          title: 'Scholars Twin Room — Sector H-13',
          city: 'Islamabad',
          area: 'Sector H-13',
          distance: '6 min walk to NUST Gate 10',
          host: 'Farhan Raza Hostels',
          rent: 19500,
          type: 'Shared Room',
          image: 'images/listings/room-2.jpg',
          status: 'pending',
          submitted: '2026-12-11',
          description: 'Twin-sharing room with twin study desks, high-speed fiber Wi-Fi, optional mess plan, and 24/7 security gate.'
        },
        {
          id: 'rm-203',
          title: 'Quiet Annex Room off Canal Bank',
          city: 'Lahore',
          area: 'Johar Town',
          distance: '8 min shuttle to PU & UMT',
          host: 'Sadia Khan Residences',
          rent: 21000,
          type: 'Private Room',
          image: 'images/listings/room-3.jpg',
          status: 'approved',
          submitted: '2026-11-22',
          description: 'Independent ground-floor room opening onto a shaded courtyard with kitchen access and standby generator.'
        },
        {
          id: 'rm-204',
          title: 'Gulshan Study Hostel Wing',
          city: 'Karachi',
          area: 'Gulshan-e-Iqbal',
          distance: '7 min drive to KU & IBA',
          host: 'Al-Noor Student Housing',
          rent: 16500,
          type: 'Hostel Interior',
          image: 'images/listings/room-6.jpg',
          status: 'approved',
          submitted: '2026-11-18',
          description: 'Managed hostel room with RO drinking water, biometric entry, reading lounge, and inverter cooling.'
        },
        {
          id: 'rm-205',
          title: 'Budget Boarding Room — Board Bazaar',
          city: 'Peshawar',
          area: 'Board Bazaar',
          distance: '5 min BRT to University Campus',
          host: 'Bilal Residency Group',
          rent: 9500,
          type: 'Hostel Interior',
          image: 'images/listings/room-4.jpg',
          status: 'rejected',
          submitted: '2026-12-03',
          description: 'Submitted with incomplete utility verification and outdated photographs; flagged for host photo update.'
        },
        {
          id: 'rm-206',
          title: 'Executive Study Suite — F-10 Markaz',
          city: 'Islamabad',
          area: 'Sector F-10',
          distance: '10 min metro commute to FAST',
          host: 'Capital Campus Homes',
          rent: 32000,
          type: 'Private Studio',
          image: 'images/listings/room-8.jpg',
          status: 'pending',
          submitted: '2026-12-11',
          description: 'Bright corner suite with ergonomic chair, attached bath, kitchenette, and rooftop solar backup.'
        }
      ],
      reports: [
        {
          id: 'rep-301',
          listingId: 'rm-202',
          listingTitle: 'Scholars Twin Room — Sector H-13',
          category: 'Advance Deposit Dispute',
          reporter: 'Hamza Khattak (Demo Student)',
          reportedAt: '2026-12-11',
          details: 'Host requested two months non-refundable advance via chat before allowing an in-person room walkthrough.',
          status: 'pending'
        },
        {
          id: 'rep-302',
          listingId: 'rm-205',
          listingTitle: 'Budget Boarding Room — Board Bazaar',
          category: 'Outdated Photos',
          reporter: 'Zainab Afridi (Demo Student)',
          reportedAt: '2026-12-08',
          details: 'Uploaded bedroom photos did not match the bunk configuration shown on inspection.',
          status: 'pending'
        },
        {
          id: 'rep-303',
          listingId: 'rm-203',
          listingTitle: 'Quiet Annex Room off Canal Bank',
          category: 'Incorrect Utility Info',
          reporter: 'Sanaullah Qureshi (Demo Student)',
          reportedAt: '2026-12-02',
          details: 'Listing originally marked generator backup as free; host clarified diesel surcharge applies during outages.',
          status: 'resolved'
        }
      ],
      verifications: [
        {
          id: 'ver-401',
          userId: 'u-102',
          applicant: 'Hamza Khattak',
          type: 'student',
          institution: 'NUST H-12, Islamabad',
          docRef: 'Demo Campus Card #NUST-26-884',
          submitted: '2026-12-10',
          notes: 'Matched .edu.pk email domain and current semester enrollment card.',
          status: 'pending'
        },
        {
          id: 'ver-402',
          userId: 'u-105',
          applicant: 'Farhan Raza Hostels',
          type: 'owner',
          institution: 'Sector G-11, Islamabad',
          docRef: 'Demo Deed & Utility Bill #ISB-G11-442',
          submitted: '2026-12-09',
          notes: 'Submitted property utility bill matching host name and Sector H-13 hostel address.',
          status: 'pending'
        },
        {
          id: 'ver-403',
          userId: 'u-101',
          applicant: 'Zainab Afridi',
          type: 'student',
          institution: 'UET Peshawar',
          docRef: 'Demo Campus Card #UET-25-319',
          submitted: '2026-11-28',
          notes: 'Verified undergraduate student registration.',
          status: 'approved'
        },
        {
          id: 'ver-404',
          userId: 'u-107',
          applicant: 'Bilal Residency Group',
          type: 'owner',
          institution: 'Johar Town, Lahore',
          docRef: 'Demo Lease Authorization #LHR-118',
          submitted: '2026-12-04',
          notes: 'Awaiting clearer copy of landlord authorization signature.',
          status: 'pending'
        }
      ]
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      var parsed = JSON.parse(raw);
      var base = getDefaultState();
      var loadedReports = Array.isArray(parsed.reports) ? parsed.reports : base.reports;
      loadedReports = loadedReports.map(function (r) {
        return Object.assign({}, r, { status: r.status === 'open' ? 'pending' : r.status });
      });
      return {
        activeSection: parsed.activeSection || base.activeSection,
        settings: Object.assign({}, base.settings, parsed.settings || {}),
        users: Array.isArray(parsed.users) ? parsed.users : base.users,
        listings: Array.isArray(parsed.listings) ? parsed.listings : base.listings,
        reports: loadedReports,
        verifications: Array.isArray(parsed.verifications) ? parsed.verifications : base.verifications
      };
    } catch (e) {
      return getDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      showToast('Could not save changes to localStorage.', 'error');
      return false;
    }
  }

  var state = loadState();
  var qs = function (sel, root) { return (root || document).querySelector(sel); };
  var qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    return String(name || 'U')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (w) { return w.charAt(0).toUpperCase(); })
      .join('');
  }

  function formatPKR(n) {
    return 'PKR ' + Number(n || 0).toLocaleString('en-PK');
  }

  var toastTimer = null;
  function showToast(msg, type) {
    var toast = qs('#adminToast');
    if (!toast) return;
    var kind = type === 'error' ? 'error' : (type === 'info' ? 'info' : 'success');
    var iconCls = kind === 'error'
      ? 'bi-exclamation-triangle-fill'
      : (kind === 'info' ? 'bi-info-circle-fill' : 'bi-check-circle-fill');
    toast.className = 'admin-toast admin-toast--' + kind;
    toast.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    toast.innerHTML = '<i class="bi ' + iconCls + '" aria-hidden="true"></i><span>' + esc(msg) + '</span>';
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 2800);
  }

  /* ----------------------------------------------------------------
     Theme Management (Light / Dark persisted in localStorage)
  ---------------------------------------------------------------- */
  function getStoredTheme() {
    try {
      return (localStorage.getItem(THEME_KEY) || localStorage.getItem(DASH_THEME_KEY)) === 'dark' ? 'dark' : 'light';
    } catch (e) {
      return 'light';
    }
  }

  function applyTheme(theme) {
    var resolved = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', resolved);
    document.body.setAttribute('data-theme', resolved);

    var btn = qs('#adminThemeToggle');
    if (btn) {
      var isDark = resolved === 'dark';
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      var icon = btn.querySelector('i');
      if (icon) icon.className = isDark ? 'bi bi-sun-fill' : 'bi bi-moon-stars';
      var lbl = btn.querySelector('.admin-theme-btn__label');
      if (lbl) lbl.textContent = isDark ? 'Light' : 'Dark';
    }

    var lightBtn = qs('#settingsThemeLight');
    var darkBtn = qs('#settingsThemeDark');
    if (lightBtn && darkBtn) {
      lightBtn.className = 'btn-rr btn-rr-sm ' + (resolved === 'light' ? 'btn-rr-primary' : 'btn-rr-secondary');
      darkBtn.className = 'btn-rr btn-rr-sm ' + (resolved === 'dark' ? 'btn-rr-primary' : 'btn-rr-secondary');
    }
  }

  function setTheme(theme) {
    var resolved = theme === 'dark' ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_KEY, resolved);
      localStorage.setItem(DASH_THEME_KEY, resolved);
    } catch (e) {}
    applyTheme(resolved);
  }

  /* ----------------------------------------------------------------
     Navigation & Mobile Sidebar
  ---------------------------------------------------------------- */
  function openSidebar() {
    var sb = qs('#adminSidebar');
    var ov = qs('#adminOverlay');
    var tg = qs('#adminSidebarToggle');
    if (sb) sb.classList.add('is-open');
    if (ov) ov.classList.add('is-visible');
    if (tg) tg.setAttribute('aria-expanded', 'true');
  }

  function closeSidebar() {
    var sb = qs('#adminSidebar');
    var ov = qs('#adminOverlay');
    var tg = qs('#adminSidebarToggle');
    if (sb) sb.classList.remove('is-open');
    if (ov) ov.classList.remove('is-visible');
    if (tg) tg.setAttribute('aria-expanded', 'false');
  }

  function switchSection(sectionId, presetFilter) {
    if (!SECTION_TITLES[sectionId]) sectionId = 'overview';
    state.activeSection = sectionId;
    saveState();

    qsa('[data-admin-section]').forEach(function (sec) {
      sec.hidden = sec.getAttribute('data-admin-section') !== sectionId;
    });

    qsa('[data-admin-nav]').forEach(function (btn) {
      var active = btn.getAttribute('data-admin-nav') === sectionId;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    var titleEl = qs('#adminTopbarTitle');
    if (titleEl) titleEl.textContent = SECTION_TITLES[sectionId];

    if (presetFilter && sectionId === 'listings') {
      var lsf = qs('#listingStatusFilter');
      if (lsf) lsf.value = presetFilter;
    }

    closeSidebar();
    renderAll();
  }

  /* ----------------------------------------------------------------
     KPIs, Badges & Overview
  ---------------------------------------------------------------- */
  function updateCountsAndOverview() {
    var totalUsers = state.users.length;
    var totalListings = state.listings.length;
    var pendingListings = state.listings.filter(function (l) { return l.status === 'pending'; });
    var pendingReports = state.reports.filter(function (r) { return r.status === 'pending'; });
    var pendingVerify = state.verifications.filter(function (v) { return v.status === 'pending'; });

    qs('#kpiTotalUsers').textContent = String(totalUsers);
    qs('#kpiUsersSub').textContent = state.users.filter(function (u) { return u.role === 'student'; }).length + ' students · ' + state.users.filter(function (u) { return u.role === 'host'; }).length + ' hosts';

    qs('#kpiTotalListings').textContent = String(totalListings);
    qs('#kpiListingsSub').textContent = state.listings.filter(function (l) { return l.status === 'approved'; }).length + ' live on directory';

    qs('#kpiPendingListings').textContent = String(pendingListings.length);
    qs('#kpiPendingSub').textContent = pendingListings.length ? 'Requires approval review' : 'Queue clear';

    qs('#kpiOpenReports').textContent = String(pendingReports.length);
    qs('#kpiReportsSub').textContent = pendingReports.length ? 'Pending user complaints' : 'No pending complaints';

    qs('#navBadgeUsers').textContent = String(totalUsers);
    qs('#navBadgePending').textContent = String(pendingListings.length);
    qs('#navBadgeReports').textContent = String(pendingReports.length);
    qs('#navBadgeVerify').textContent = String(pendingVerify.length);

    // Overview Pending Rooms preview
    var pendingContainer = qs('#overviewPendingListings');
    if (pendingContainer) {
      if (!pendingListings.length) {
        pendingContainer.innerHTML = '<p class="admin-empty__sub">All submitted rooms have been reviewed.</p>';
      } else {
        pendingContainer.innerHTML = '<div class="admin-mini-list">' + pendingListings.slice(0, 3).map(function (l) {
          return (
            '<div class="admin-mini-row">' +
              '<div class="admin-mini-row__info">' +
                '<p class="admin-mini-row__title">' + esc(l.title) + '</p>' +
                '<p class="admin-mini-row__meta">' + esc(l.city) + ' · ' + esc(formatPKR(l.rent)) + '/mo · ' + esc(l.host) + '</p>' +
              '</div>' +
              '<div class="admin-mini-row__actions">' +
                '<button type="button" class="admin-btn-xs admin-btn-xs--approve" data-listing-action="approve" data-id="' + esc(l.id) + '">Approve</button>' +
                '<button type="button" class="admin-btn-xs admin-btn-xs--reject" data-listing-action="reject" data-id="' + esc(l.id) + '">Reject</button>' +
              '</div>' +
            '</div>'
          );
        }).join('') + '</div>';
      }
    }

    // Overview City Distribution
    var cityBox = qs('#overviewCityBreakdown');
    if (cityBox) {
      var cities = ['Peshawar', 'Islamabad', 'Lahore', 'Karachi'];
      cityBox.innerHTML = '<div class="admin-city-bars">' + cities.map(function (city) {
        var count = state.listings.filter(function (l) { return l.city === city; }).length;
        var pct = totalListings ? Math.round((count / totalListings) * 100) : 0;
        return (
          '<div>' +
            '<div class="admin-city-row__head"><span>' + esc(city) + '</span><span class="admin-city-row__count">' + count + ' (' + pct + '%)</span></div>' +
            '<div class="admin-progress-track"><div class="admin-progress-fill" style="width:' + pct + '%"></div></div>' +
          '</div>'
        );
      }).join('') + '</div>';
    }

    // Overview Recent Reports
    var repBox = qs('#overviewRecentReports');
    if (repBox) {
      var recentReps = pendingReports.length ? pendingReports : state.reports.slice(0, 2);
      repBox.innerHTML = '<div class="admin-mini-list">' + recentReps.slice(0, 3).map(function (r) {
        var pillCls = r.status === 'pending' ? 'admin-pill--danger' : (r.status === 'resolved' ? 'admin-pill--success' : 'admin-pill--neutral');
        return (
          '<div class="admin-mini-row">' +
            '<div class="admin-mini-row__info">' +
              '<p class="admin-mini-row__title">' + esc(r.category) + ' — ' + esc(r.listingTitle) + '</p>' +
              '<p class="admin-mini-row__meta">Reported by ' + esc(r.reporter) + '</p>' +
            '</div>' +
            '<span class="admin-pill ' + pillCls + '">' + esc(r.status.toUpperCase()) + '</span>' +
          '</div>'
        );
      }).join('') + '</div>';
    }

    // Overview Verification Queue
    var verBox = qs('#overviewVerificationQueue');
    if (verBox) {
      if (!pendingVerify.length) {
        verBox.innerHTML = '<p class="admin-empty__sub">No pending verification requests.</p>';
      } else {
        verBox.innerHTML = '<div class="admin-mini-list">' + pendingVerify.slice(0, 3).map(function (v) {
          return (
            '<div class="admin-mini-row">' +
              '<div class="admin-mini-row__info">' +
                '<p class="admin-mini-row__title">' + esc(v.applicant) + ' (' + (v.type === 'student' ? 'Student' : 'Owner') + ')</p>' +
                '<p class="admin-mini-row__meta">' + esc(v.institution) + ' · ' + esc(v.docRef) + '</p>' +
              '</div>' +
              '<div class="admin-mini-row__actions">' +
                '<button type="button" class="admin-btn-xs admin-btn-xs--approve" data-verify-action="approved" data-id="' + esc(v.id) + '">Verify</button>' +
              '</div>' +
            '</div>'
          );
        }).join('') + '</div>';
      }
    }
  }

  /* ----------------------------------------------------------------
     Users Table
  ---------------------------------------------------------------- */
  function renderUsers() {
    var q = (qs('#userSearchInput') ? qs('#userSearchInput').value : '').trim().toLowerCase();
    var role = qs('#userRoleFilter') ? qs('#userRoleFilter').value : 'all';
    var status = qs('#userStatusFilter') ? qs('#userStatusFilter').value : 'all';

    var filtered = state.users.filter(function (u) {
      if (role !== 'all' && u.role !== role) return false;
      if (status !== 'all' && u.status !== status) return false;
      if (q) {
        var hay = (u.name + ' ' + u.email + ' ' + u.city + ' ' + u.hub).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var tbody = qs('#usersTableBody');
    var empty = qs('#usersEmptyState');
    if (!tbody) return;

    if (!filtered.length) {
      tbody.innerHTML = '';
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;

    tbody.innerHTML = filtered.map(function (u) {
      var roleBadge = u.role === 'student'
        ? '<span class="admin-pill admin-pill--info">Student</span>'
        : '<span class="admin-pill admin-pill--neutral">Property Owner</span>';
      var verifyBadge = u.verified === 'verified'
        ? '<span class="admin-pill admin-pill--success"><i class="bi bi-patch-check-fill" aria-hidden="true"></i> Verified</span>'
        : (u.verified === 'pending'
            ? '<span class="admin-pill admin-pill--warn">Pending</span>'
            : '<span class="admin-pill admin-pill--neutral">Unverified</span>');
      var statusBadge = u.status === 'active'
        ? '<span class="admin-pill admin-pill--success">Active</span>'
        : (u.status === 'suspended'
            ? '<span class="admin-pill admin-pill--danger">Suspended</span>'
            : '<span class="admin-pill admin-pill--warn">Pending</span>');
      var toggleAction = u.status === 'suspended'
        ? '<button type="button" class="admin-btn-xs admin-btn-xs--approve" data-user-action="activate" data-id="' + esc(u.id) + '">Activate</button>'
        : '<button type="button" class="admin-btn-xs admin-btn-xs--reject" data-user-action="suspend" data-id="' + esc(u.id) + '">Suspend</button>';

      return (
        '<tr>' +
          '<td data-label="User"><div class="admin-user-cell"><div class="admin-user-avatar">' + esc(initials(u.name)) + '</div><div><p class="admin-user-name">' + esc(u.name) + '</p><p class="admin-user-email">' + esc(u.email) + '</p></div></div></td>' +
          '<td data-label="Role">' + roleBadge + '</td>' +
          '<td data-label="Campus / City">' + esc(u.hub) + ' · ' + esc(u.city) + '</td>' +
          '<td data-label="Verification">' + verifyBadge + '</td>' +
          '<td data-label="Status">' + statusBadge + '</td>' +
          '<td data-label="Joined">' + esc(u.joined) + '</td>' +
          '<td data-label="Actions"><div class="admin-row-actions">' +
            '<button type="button" class="admin-btn-xs" data-user-action="inspect" data-id="' + esc(u.id) + '"><i class="bi bi-eye" aria-hidden="true"></i> View</button>' +
            (u.verified !== 'verified' ? '<button type="button" class="admin-btn-xs" data-user-action="verify" data-id="' + esc(u.id) + '">Verify</button>' : '') +
            toggleAction +
          '</div></td>' +
        '</tr>'
      );
    }).join('');
  }

  /* ----------------------------------------------------------------
     Room Management Grid & Modal Inspection
  ---------------------------------------------------------------- */
  function statusPill(status) {
    if (status === 'approved') return '<span class="admin-pill admin-pill--success">Approved</span>';
    if (status === 'rejected') return '<span class="admin-pill admin-pill--danger">Rejected</span>';
    return '<span class="admin-pill admin-pill--warn">Pending</span>';
  }

  function renderListings() {
    var q = (qs('#listingSearchInput') ? qs('#listingSearchInput').value : '').trim().toLowerCase();
    var city = qs('#listingCityFilter') ? qs('#listingCityFilter').value : 'all';
    var status = qs('#listingStatusFilter') ? qs('#listingStatusFilter').value : 'all';

    var filtered = state.listings.filter(function (l) {
      if (city !== 'all' && l.city !== city) return false;
      if (status !== 'all' && l.status !== status) return false;
      if (q) {
        var hay = (l.title + ' ' + l.area + ' ' + l.city + ' ' + l.host + ' ' + l.type).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var grid = qs('#adminListingsGrid');
    var empty = qs('#listingsEmptyState');
    if (!grid) return;

    if (!filtered.length) {
      grid.innerHTML = '';
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;

    grid.innerHTML = filtered.map(function (l) {
      return (
        '<article class="admin-room-card">' +
          '<div class="admin-room-card__img-wrap">' +
            '<img class="admin-room-card__img" src="' + esc(l.image) + '" alt="' + esc(l.title) + '" loading="lazy" onerror="this.src=\'images/listings/room-1.jpg\'" />' +
            '<div class="admin-room-card__status">' + statusPill(l.status) + '</div>' +
          '</div>' +
          '<div class="admin-room-card__body">' +
            '<h3 class="admin-room-card__title">' + esc(l.title) + '</h3>' +
            '<p class="admin-room-card__meta">' + esc(l.area) + ', ' + esc(l.city) + ' · ' + esc(l.distance) + '</p>' +
            '<p class="admin-room-card__meta">Host: ' + esc(l.host) + ' · ' + esc(l.type) + '</p>' +
            '<p class="admin-room-card__price">' + esc(formatPKR(l.rent)) + ' / month</p>' +
            '<div class="admin-room-card__actions">' +
              '<button type="button" class="admin-btn-xs" data-listing-action="inspect" data-id="' + esc(l.id) + '"><i class="bi bi-eye" aria-hidden="true"></i> View</button>' +
              (l.status !== 'approved' ? '<button type="button" class="admin-btn-xs admin-btn-xs--approve" data-listing-action="approve" data-id="' + esc(l.id) + '"><i class="bi bi-check2" aria-hidden="true"></i> Approve</button>' : '') +
              (l.status !== 'rejected' ? '<button type="button" class="admin-btn-xs admin-btn-xs--reject" data-listing-action="reject" data-id="' + esc(l.id) + '"><i class="bi bi-x" aria-hidden="true"></i> Reject</button>' : '') +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function openListingModal(listingId) {
    var item = state.listings.find(function (l) { return l.id === listingId; });
    if (!item) return;
    var modal = qs('#adminDetailModal');
    var title = qs('#adminModalTitle');
    var body = qs('#adminModalBody');
    if (!modal || !body) return;

    if (title) title.textContent = 'Room Inspection — ' + item.city;
    body.innerHTML =
      '<img class="admin-modal__img" src="' + esc(item.image) + '" alt="' + esc(item.title) + '" />' +
      '<div class="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-2">' +
        statusPill(item.status) +
        '<span class="admin-room-card__price">' + esc(formatPKR(item.rent)) + ' / month</span>' +
      '</div>' +
      '<h4 class="admin-item-card__title">' + esc(item.title) + '</h4>' +
      '<p class="admin-item-card__meta mb-3">' + esc(item.area) + ', ' + esc(item.city) + ' · ' + esc(item.distance) + ' · Host: ' + esc(item.host) + '</p>' +
      '<p class="admin-item-card__desc mb-4">' + esc(item.description) + '</p>' +
      '<div class="d-flex gap-2 flex-wrap">' +
        '<button type="button" class="btn-rr btn-rr-primary btn-rr-sm" data-modal-listing="approve" data-id="' + esc(item.id) + '"><i class="bi bi-check2-circle" aria-hidden="true"></i> Approve Listing</button>' +
        '<button type="button" class="btn-rr btn-rr-secondary btn-rr-sm" data-modal-listing="reject" data-id="' + esc(item.id) + '"><i class="bi bi-slash-circle" aria-hidden="true"></i> Reject Listing</button>' +
      '</div>';

    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    qs('#adminModalClose')?.focus();
  }

  function openUserModal(userId) {
    var user = state.users.find(function (u) { return u.id === userId; });
    if (!user) {
      showToast('User record not found.', 'error');
      return;
    }
    var modal = qs('#adminDetailModal');
    var title = qs('#adminModalTitle');
    var body = qs('#adminModalBody');
    if (!modal || !body) return;

    var userListings = state.listings.filter(function (l) { return l.host === user.name; }).length;
    var userVerifications = state.verifications.filter(function (v) { return v.userId === user.id; }).length;

    if (title) title.textContent = 'User Profile — Demo Record';
    body.innerHTML =
      '<div class="admin-detail-head">' +
        '<div class="admin-detail-avatar">' + esc(initials(user.name)) + '</div>' +
        '<div>' +
          '<h4 class="admin-item-card__title mb-1">' + esc(user.name) + '</h4>' +
          '<p class="admin-item-card__meta">' + esc(user.email) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="admin-detail-grid">' +
        '<div class="admin-detail-item"><span class="admin-detail-item__label">Role</span><span class="admin-detail-item__val">' + (user.role === 'student' ? 'Student' : 'Property Owner') + '</span></div>' +
        '<div class="admin-detail-item"><span class="admin-detail-item__label">Campus / City</span><span class="admin-detail-item__val">' + esc(user.hub) + ' (' + esc(user.city) + ')</span></div>' +
        '<div class="admin-detail-item"><span class="admin-detail-item__label">Verification</span><span class="admin-detail-item__val">' + esc(user.verified.toUpperCase()) + '</span></div>' +
        '<div class="admin-detail-item"><span class="admin-detail-item__label">Account Status</span><span class="admin-detail-item__val">' + esc(user.status.toUpperCase()) + '</span></div>' +
        '<div class="admin-detail-item"><span class="admin-detail-item__label">Joined</span><span class="admin-detail-item__val">' + esc(user.joined) + '</span></div>' +
        '<div class="admin-detail-item"><span class="admin-detail-item__label">Demo Activity</span><span class="admin-detail-item__val">' + userListings + ' listings · ' + userVerifications + ' verifications</span></div>' +
      '</div>' +
      '<div class="d-flex gap-2 flex-wrap">' +
        (user.verified !== 'verified' ? '<button type="button" class="btn-rr btn-rr-primary btn-rr-sm" data-modal-user="verify" data-id="' + esc(user.id) + '">Mark Verified</button>' : '') +
        (user.status === 'suspended'
          ? '<button type="button" class="btn-rr btn-rr-primary btn-rr-sm" data-modal-user="activate" data-id="' + esc(user.id) + '">Activate Account</button>'
          : '<button type="button" class="btn-rr btn-rr-secondary btn-rr-sm" data-modal-user="suspend" data-id="' + esc(user.id) + '">Suspend Account</button>') +
      '</div>';

    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    qs('#adminModalClose')?.focus();
  }

  function openReportModal(reportId) {
    var rep = state.reports.find(function (r) { return r.id === reportId; });
    if (!rep) {
      showToast('Complaint record not found.', 'error');
      return;
    }
    var modal = qs('#adminDetailModal');
    var title = qs('#adminModalTitle');
    var body = qs('#adminModalBody');
    if (!modal || !body) return;

    var stCls = rep.status === 'pending' ? 'admin-pill--danger' : (rep.status === 'resolved' ? 'admin-pill--success' : 'admin-pill--neutral');
    if (title) title.textContent = 'Complaint #' + rep.id;
    body.innerHTML =
      '<div class="d-flex align-items-center gap-2 flex-wrap mb-3">' +
        '<span class="admin-pill ' + stCls + '">' + esc(rep.status.toUpperCase()) + '</span>' +
        '<span class="admin-pill admin-pill--warn">' + esc(rep.category) + '</span>' +
      '</div>' +
      '<h4 class="admin-item-card__title mb-2">' + esc(rep.listingTitle) + '</h4>' +
      '<p class="admin-item-card__desc mb-4">' + esc(rep.details) + '</p>' +
      '<div class="admin-detail-grid">' +
        '<div class="admin-detail-item"><span class="admin-detail-item__label">Reporter</span><span class="admin-detail-item__val">' + esc(rep.reporter) + '</span></div>' +
        '<div class="admin-detail-item"><span class="admin-detail-item__label">Reported Date</span><span class="admin-detail-item__val">' + esc(rep.reportedAt) + '</span></div>' +
      '</div>' +
      '<div class="d-flex gap-2 flex-wrap">' +
        (rep.status !== 'resolved' ? '<button type="button" class="btn-rr btn-rr-primary btn-rr-sm" data-modal-report="resolved" data-id="' + esc(rep.id) + '">Mark Resolved</button>' : '') +
        (rep.status !== 'pending' ? '<button type="button" class="btn-rr btn-rr-secondary btn-rr-sm" data-modal-report="pending" data-id="' + esc(rep.id) + '">Mark Pending</button>' : '') +
        '<button type="button" class="btn-rr btn-rr-ghost btn-rr-sm" data-listing-action="inspect" data-id="' + esc(rep.listingId) + '">Inspect Room</button>' +
      '</div>';

    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    qs('#adminModalClose')?.focus();
  }

  function closeModal() {
    var modal = qs('#adminDetailModal');
    if (!modal) return;
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
  }

  /* ----------------------------------------------------------------
     Reports Section
  ---------------------------------------------------------------- */
  function renderReports() {
    var q = (qs('#reportSearchInput') ? qs('#reportSearchInput').value : '').trim().toLowerCase();
    var status = qs('#reportStatusFilter') ? qs('#reportStatusFilter').value : 'all';

    var filtered = state.reports.filter(function (r) {
      if (status !== 'all' && r.status !== status) return false;
      if (q) {
        var hay = (r.category + ' ' + r.listingTitle + ' ' + r.reporter + ' ' + r.details).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var list = qs('#adminReportsList');
    var empty = qs('#reportsEmptyState');
    if (!list) return;

    if (!filtered.length) {
      list.innerHTML = '';
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;

    list.innerHTML = filtered.map(function (r) {
      var stCls = r.status === 'pending' ? 'admin-pill--danger' : (r.status === 'resolved' ? 'admin-pill--success' : 'admin-pill--neutral');
      return (
        '<article class="admin-item-card">' +
          '<div class="admin-item-card__main">' +
            '<div class="admin-item-card__badges">' +
              '<span class="admin-pill ' + stCls + '">' + esc(r.status.toUpperCase()) + '</span>' +
              '<span class="admin-pill admin-pill--warn">' + esc(r.category) + '</span>' +
              '<span class="admin-item-card__meta">Report #' + esc(r.id) + '</span>' +
            '</div>' +
            '<h3 class="admin-item-card__title">' + esc(r.listingTitle) + '</h3>' +
            '<p class="admin-item-card__desc">' + esc(r.details) + '</p>' +
            '<p class="admin-item-card__meta">Reported by ' + esc(r.reporter) + ' on ' + esc(r.reportedAt) + '</p>' +
          '</div>' +
          '<div class="admin-item-card__actions">' +
            '<button type="button" class="admin-btn-xs" data-report-action="inspect" data-id="' + esc(r.id) + '"><i class="bi bi-eye" aria-hidden="true"></i> View</button>' +
            '<button type="button" class="admin-btn-xs" data-listing-action="inspect" data-id="' + esc(r.listingId) + '">Inspect Room</button>' +
            (r.status !== 'resolved' ? '<button type="button" class="admin-btn-xs admin-btn-xs--approve" data-report-action="resolved" data-id="' + esc(r.id) + '">Mark Resolved</button>' : '') +
            (r.status !== 'pending' ? '<button type="button" class="admin-btn-xs" data-report-action="pending" data-id="' + esc(r.id) + '">Mark Pending</button>' : '') +
            (r.status !== 'dismissed' ? '<button type="button" class="admin-btn-xs admin-btn-xs--reject" data-report-action="dismissed" data-id="' + esc(r.id) + '">Dismiss</button>' : '') +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  /* ----------------------------------------------------------------
     Verification Section
  ---------------------------------------------------------------- */
  function renderVerifications() {
    var q = (qs('#verifySearchInput') ? qs('#verifySearchInput').value : '').trim().toLowerCase();
    var type = qs('#verifyTypeFilter') ? qs('#verifyTypeFilter').value : 'all';
    var status = qs('#verifyStatusFilter') ? qs('#verifyStatusFilter').value : 'all';

    var filtered = state.verifications.filter(function (v) {
      if (type !== 'all' && v.type !== type) return false;
      if (status !== 'all' && v.status !== status) return false;
      if (q) {
        var hay = (v.applicant + ' ' + v.institution + ' ' + v.docRef + ' ' + v.notes).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var list = qs('#adminVerificationList');
    var empty = qs('#verifyEmptyState');
    if (!list) return;

    if (!filtered.length) {
      list.innerHTML = '';
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;

    list.innerHTML = filtered.map(function (v) {
      var typePill = v.type === 'student'
        ? '<span class="admin-pill admin-pill--info">Student Verification</span>'
        : '<span class="admin-pill admin-pill--neutral">Property Owner Verification</span>';
      var stPill = v.status === 'approved'
        ? '<span class="admin-pill admin-pill--success">Approved</span>'
        : (v.status === 'rejected'
            ? '<span class="admin-pill admin-pill--danger">Rejected</span>'
            : '<span class="admin-pill admin-pill--warn">Pending</span>');

      return (
        '<article class="admin-item-card">' +
          '<div class="admin-item-card__main">' +
            '<div class="admin-item-card__badges">' + typePill + stPill + '</div>' +
            '<h3 class="admin-item-card__title">' + esc(v.applicant) + '</h3>' +
            '<p class="admin-item-card__desc">' + esc(v.notes) + '</p>' +
            '<p class="admin-item-card__meta">' + esc(v.institution) + ' · ' + esc(v.docRef) + ' · Submitted ' + esc(v.submitted) + '</p>' +
          '</div>' +
          '<div class="admin-item-card__actions">' +
            (v.status !== 'approved' ? '<button type="button" class="admin-btn-xs admin-btn-xs--approve" data-verify-action="approved" data-id="' + esc(v.id) + '">Approve</button>' : '') +
            (v.status !== 'rejected' ? '<button type="button" class="admin-btn-xs admin-btn-xs--reject" data-verify-action="rejected" data-id="' + esc(v.id) + '">Reject</button>' : '') +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function renderSettings() {
    var m = qs('#settingManualApproval');
    var h = qs('#settingAutoHighlightReports');
    var c = qs('#settingRequireCampusId');
    if (m) m.checked = !!state.settings.manualApproval;
    if (h) h.checked = !!state.settings.autoHighlightReports;
    if (c) c.checked = !!state.settings.requireCampusId;
  }

  function renderAll() {
    updateCountsAndOverview();
    renderUsers();
    renderListings();
    renderReports();
    renderVerifications();
    renderSettings();
  }

  /* ----------------------------------------------------------------
     Actions & Event Wiring
  ---------------------------------------------------------------- */
  function handleListingAction(action, id) {
    if (action === 'inspect') {
      var found = state.listings.some(function (l) { return l.id === id; });
      if (!found) {
        showToast('Listing record could not be found.', 'error');
        return;
      }
      openListingModal(id);
      return;
    }
    var item = state.listings.find(function (l) { return l.id === id; });
    if (!item) {
      showToast('Unable to update listing — item not found.', 'error');
      return;
    }
    item.status = action === 'approve' ? 'approved' : 'rejected';
    if (sbState.liveMode) {
      sbRest('room_listings?id=eq.' + encodeURIComponent(id), 'PATCH', { status: item.status })
        .then(function () {
          renderAll();
          showToast(action === 'approve' ? 'Listing approved in Supabase.' : 'Listing rejected in Supabase.', action === 'approve' ? 'success' : 'info');
        })
        .catch(function (err) {
          showToast(err.message || 'Failed to update listing in Supabase.', 'error');
        });
      return;
    }
    saveState();
    renderAll();
    showToast(
      action === 'approve' ? 'Listing approved and published (demo).' : 'Listing rejected and hidden (demo).',
      action === 'approve' ? 'success' : 'info'
    );
  }

  function handleUserAction(action, uid) {
    if (action === 'inspect') {
      openUserModal(uid);
      return;
    }
    var user = state.users.find(function (u) { return u.id === uid; });
    if (!user) {
      showToast('Unable to update user — record not found.', 'error');
      return;
    }
    var patchBody = {};
    var toastMsg = '';
    var toastType = 'success';
    if (action === 'verify') {
      user.verified = 'verified';
      if (user.status === 'pending') user.status = 'active';
      patchBody = { verification_status: 'verified', account_status: user.status };
      toastMsg = user.name + ' marked verified';
    } else if (action === 'suspend') {
      user.status = 'suspended';
      patchBody = { account_status: 'suspended' };
      toastMsg = user.name + ' account suspended';
      toastType = 'info';
    } else if (action === 'activate') {
      user.status = 'active';
      patchBody = { account_status: 'active' };
      toastMsg = user.name + ' account activated';
    }
    if (sbState.liveMode) {
      sbRest('profiles?id=eq.' + encodeURIComponent(uid), 'PATCH', patchBody)
        .then(function () {
          renderAll();
          showToast(toastMsg + ' in Supabase.', toastType);
        })
        .catch(function (err) {
          showToast(err.message || 'Failed to update user in Supabase.', 'error');
        });
      return;
    }
    saveState();
    renderAll();
    showToast(toastMsg + ' (demo).', toastType);
  }

  function handleReportAction(action, rid) {
    if (action === 'inspect') {
      openReportModal(rid);
      return;
    }
    var rep = state.reports.find(function (r) { return r.id === rid; });
    if (!rep) {
      showToast('Complaint record not found.', 'error');
      return;
    }
    rep.status = action;
    if (sbState.liveMode) {
      sbRest('reports?id=eq.' + encodeURIComponent(rid), 'PATCH', {
        status: action,
        reviewed_by: sbState.adminProfile?.id || null,
        reviewed_at: new Date().toISOString()
      }).then(function () {
        renderAll();
        showToast('Report #' + rep.id + ' marked as ' + action + ' in Supabase.', action === 'resolved' ? 'success' : 'info');
      }).catch(function (err) {
        showToast(err.message || 'Failed to update report in Supabase.', 'error');
      });
      return;
    }
    saveState();
    renderAll();
    showToast(
      'Report #' + rep.id + ' marked as ' + action + ' (demo).',
      action === 'resolved' ? 'success' : 'info'
    );
  }

  function bindEvents() {
    // Sidebar nav items & overview quick jumps
    document.addEventListener('click', function (e) {
      var navBtn = e.target.closest('[data-admin-nav]');
      if (navBtn) {
        switchSection(navBtn.getAttribute('data-admin-nav'));
        return;
      }
      var jumpBtn = e.target.closest('[data-admin-jump]');
      if (jumpBtn) {
        switchSection(jumpBtn.getAttribute('data-admin-jump'), jumpBtn.getAttribute('data-preset-filter'));
        return;
      }

      var listingBtn = e.target.closest('[data-listing-action]');
      if (listingBtn) {
        handleListingAction(listingBtn.getAttribute('data-listing-action'), listingBtn.getAttribute('data-id'));
        return;
      }

      var modalListingBtn = e.target.closest('[data-modal-listing]');
      if (modalListingBtn) {
        handleListingAction(modalListingBtn.getAttribute('data-modal-listing'), modalListingBtn.getAttribute('data-id'));
        closeModal();
        return;
      }

      var userBtn = e.target.closest('[data-user-action]');
      if (userBtn) {
        handleUserAction(userBtn.getAttribute('data-user-action'), userBtn.getAttribute('data-id'));
        return;
      }

      var modalUserBtn = e.target.closest('[data-modal-user]');
      if (modalUserBtn) {
        handleUserAction(modalUserBtn.getAttribute('data-modal-user'), modalUserBtn.getAttribute('data-id'));
        closeModal();
        return;
      }

      var reportBtn = e.target.closest('[data-report-action]');
      if (reportBtn) {
        handleReportAction(reportBtn.getAttribute('data-report-action'), reportBtn.getAttribute('data-id'));
        return;
      }

      var modalReportBtn = e.target.closest('[data-modal-report]');
      if (modalReportBtn) {
        handleReportAction(modalReportBtn.getAttribute('data-modal-report'), modalReportBtn.getAttribute('data-id'));
        closeModal();
        return;
      }

      var verifyBtn = e.target.closest('[data-verify-action]');
      if (verifyBtn) {
        var vid = verifyBtn.getAttribute('data-id');
        var vAct = verifyBtn.getAttribute('data-verify-action');
        var ver = state.verifications.find(function (v) { return v.id === vid; });
        if (!ver) {
          showToast('Verification request not found.', 'error');
          return;
        }
        ver.status = vAct;
        var linkedUser = state.users.find(function (u) { return u.id === ver.userId; });
        if (linkedUser) {
          linkedUser.verified = vAct === 'approved' ? 'verified' : 'unverified';
          if (vAct === 'approved' && linkedUser.status === 'pending') linkedUser.status = 'active';
        }
        if (sbState.liveMode) {
          Promise.all([
            sbRest('verification_requests?id=eq.' + encodeURIComponent(vid), 'PATCH', {
              status: vAct,
              reviewed_by: sbState.adminProfile?.id || null,
              reviewed_at: new Date().toISOString()
            }),
            linkedUser ? sbRest('profiles?id=eq.' + encodeURIComponent(linkedUser.id), 'PATCH', {
              verification_status: vAct === 'approved' ? 'verified' : 'rejected',
              account_status: linkedUser.status
            }) : Promise.resolve()
          ]).then(function () {
            renderAll();
            showToast(vAct === 'approved' ? 'Verification approved in Supabase.' : 'Verification rejected in Supabase.', vAct === 'approved' ? 'success' : 'info');
          }).catch(function (err) {
            showToast(err.message || 'Failed to update verification.', 'error');
          });
          return;
        }
        saveState();
        renderAll();
        showToast(
          vAct === 'approved' ? 'Verification approved for ' + ver.applicant + ' (demo).' : 'Verification rejected for ' + ver.applicant + ' (demo).',
          vAct === 'approved' ? 'success' : 'info'
        );
      }
    });

    // Filters & search
    ['#userSearchInput', '#userRoleFilter', '#userStatusFilter'].forEach(function (sel) {
      qs(sel)?.addEventListener('input', renderUsers);
      qs(sel)?.addEventListener('change', renderUsers);
    });
    qs('#userFilterResetBtn')?.addEventListener('click', function () {
      if (qs('#userSearchInput')) qs('#userSearchInput').value = '';
      if (qs('#userRoleFilter')) qs('#userRoleFilter').value = 'all';
      if (qs('#userStatusFilter')) qs('#userStatusFilter').value = 'all';
      renderUsers();
    });

    ['#listingSearchInput', '#listingCityFilter', '#listingStatusFilter'].forEach(function (sel) {
      qs(sel)?.addEventListener('input', renderListings);
      qs(sel)?.addEventListener('change', renderListings);
    });

    ['#reportSearchInput', '#reportStatusFilter'].forEach(function (sel) {
      qs(sel)?.addEventListener('input', renderReports);
      qs(sel)?.addEventListener('change', renderReports);
    });

    ['#verifySearchInput', '#verifyTypeFilter', '#verifyStatusFilter'].forEach(function (sel) {
      qs(sel)?.addEventListener('input', renderVerifications);
      qs(sel)?.addEventListener('change', renderVerifications);
    });

    // Mobile sidebar & modal close
    qs('#adminSidebarToggle')?.addEventListener('click', openSidebar);
    qs('#adminSidebarClose')?.addEventListener('click', closeSidebar);
    qs('#adminOverlay')?.addEventListener('click', closeSidebar);
    qs('#adminModalClose')?.addEventListener('click', closeModal);
    qs('#adminModalBackdrop')?.addEventListener('click', closeModal);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeModal();
        closeSidebar();
      }
    });

    // Theme toggle + settings theme buttons
    qs('#adminThemeToggle')?.addEventListener('click', function () {
      var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      setTheme(isDark ? 'light' : 'dark');
    });
    qs('#settingsThemeLight')?.addEventListener('click', function () { setTheme('light'); });
    qs('#settingsThemeDark')?.addEventListener('click', function () { setTheme('dark'); });

    // Settings checkboxes
    qs('#settingManualApproval')?.addEventListener('change', function (e) {
      state.settings.manualApproval = e.target.checked;
      saveState();
      showToast('Moderation setting saved (demo)');
    });
    qs('#settingAutoHighlightReports')?.addEventListener('change', function (e) {
      state.settings.autoHighlightReports = e.target.checked;
      saveState();
      showToast('Report preference saved (demo)');
    });
    qs('#settingRequireCampusId')?.addEventListener('change', function (e) {
      state.settings.requireCampusId = e.target.checked;
      saveState();
      showToast('Verification policy saved (demo)');
    });

    // Reset demo data
    function resetAllDemo() {
      var currentTheme = getStoredTheme();
      state = getDefaultState();
      saveState();
      applyTheme(currentTheme);
      switchSection('overview');
      showToast('Demo admin data restored');
    }
    qs('#adminResetDemoBtn')?.addEventListener('click', resetAllDemo);
    qs('#settingsResetBtn')?.addEventListener('click', resetAllDemo);
  }

  /* ----------------------------------------------------------------
     Supabase Auth Gate & Live Database Hydration (Phase 2)
  ---------------------------------------------------------------- */
  function getSbStorageKey() {
    if (!sbState.url) return '';
    try {
      var ref = new URL(sbState.url).hostname.split('.')[0];
      return 'sb-' + ref + '-auth-token';
    } catch (e) {
      return '';
    }
  }

  function readSbAccessToken() {
    var key = getSbStorageKey();
    if (!key) return '';
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return '';
      var parsed = JSON.parse(raw);
      return parsed?.access_token || parsed?.currentSession?.access_token || '';
    } catch (e) {
      return '';
    }
  }

  function clearSbSession() {
    var key = getSbStorageKey();
    try {
      if (key) localStorage.removeItem(key);
      var demoSess = JSON.parse(localStorage.getItem('rr_demo_session_v1') || 'null');
      if (demoSess && demoSess.provider === 'supabase') {
        localStorage.removeItem('rr_demo_session_v1');
      }
    } catch (e) {}
    sbState.accessToken = '';
    sbState.adminProfile = null;
    sbState.liveMode = false;
  }

  function sbRest(pathAndQuery, method, body) {
    var headers = {
      apikey: sbState.anonKey,
      Authorization: 'Bearer ' + (sbState.accessToken || sbState.anonKey)
    };
    if (body) {
      headers['Content-Type'] = 'application/json';
      headers.Prefer = 'return=representation';
    }
    return fetch(sbState.url + '/rest/v1/' + pathAndQuery, {
      method: method || 'GET',
      headers: headers,
      body: body ? JSON.stringify(body) : undefined
    }).then(async function (res) {
      var data = null;
      try { data = await res.json(); } catch (e) {}
      if (!res.ok) {
        throw new Error((data && data.message) || ('Supabase error ' + res.status));
      }
      return data;
    });
  }

  async function verifyAdminSessionWithToken(token) {
    if (!token) return { status: 'logged_out' };
    var userRes = await fetch(sbState.url + '/auth/v1/user', {
      headers: { apikey: sbState.anonKey, Authorization: 'Bearer ' + token }
    });
    if (!userRes.ok) return { status: 'logged_out' };
    var authUser = await userRes.json();
    if (!authUser || !authUser.id) return { status: 'logged_out' };

    sbState.accessToken = token;
    var profRows = await sbRest('profiles?id=eq.' + encodeURIComponent(authUser.id) + '&select=*');
    var profile = Array.isArray(profRows) ? profRows[0] : null;
    if (!profile || profile.role !== 'admin' || profile.account_status !== 'active') {
      return { status: 'denied', email: authUser.email, role: profile ? profile.role : 'student' };
    }
    return { status: 'admin', profile: profile };
  }

  async function hydrateLiveAdminData() {
    var results = await Promise.all([
      sbRest('profiles?select=*&order=created_at.desc'),
      sbRest('room_listings?select=*,profiles:host_id(full_name)&order=created_at.desc'),
      sbRest('reports?select=*,room_listings(title),reporter:reporter_id(full_name)&order=created_at.desc'),
      sbRest('verification_requests?select=*,applicant:user_id(full_name)&order=created_at.desc')
    ]);

    state.users = (results[0] || []).map(function (u) {
      return {
        id: u.id,
        name: u.full_name,
        email: u.email,
        role: u.role,
        city: u.city || 'Not specified',
        hub: u.university || 'Campus User',
        verified: u.verification_status || 'unverified',
        status: u.account_status || 'active',
        joined: (u.created_at || '').slice(0, 10)
      };
    });

    state.listings = (results[1] || []).map(function (l) {
      var img = Array.isArray(l.images) && l.images[0] ? (l.images[0].url || l.images[0]) : 'images/listings/room-1.jpg';
      return {
        id: l.id,
        title: l.title,
        city: l.city,
        area: l.neighbourhood,
        distance: l.campus_distance || 'Near Campus',
        host: (l.profiles && l.profiles.full_name) || 'Registered Host',
        rent: Number(l.rent_pkr || 10000),
        type: l.property_type,
        image: img,
        status: l.status,
        submitted: (l.created_at || '').slice(0, 10),
        description: l.description || ''
      };
    });

    state.reports = (results[2] || []).map(function (r) {
      return {
        id: r.id,
        listingId: r.listing_id,
        listingTitle: (r.room_listings && r.room_listings.title) || 'Listing',
        category: r.category,
        reporter: (r.reporter && r.reporter.full_name) || 'User',
        reportedAt: (r.created_at || '').slice(0, 10),
        details: r.details,
        status: r.status
      };
    });

    state.verifications = (results[3] || []).map(function (v) {
      return {
        id: v.id,
        userId: v.user_id,
        applicant: (v.applicant && v.applicant.full_name) || 'Applicant',
        type: v.applicant_type,
        institution: v.institution_or_city,
        docRef: v.document_ref,
        submitted: (v.created_at || '').slice(0, 10),
        notes: v.notes || '',
        status: v.status
      };
    });
  }

  function unlockAdminShell(isLive, profile) {
    var gate = qs('#adminAuthGate');
    var shell = qs('#adminShell');
    if (gate) gate.hidden = true;
    if (shell) shell.hidden = false;

    sbState.liveMode = Boolean(isLive);
    sbState.adminProfile = profile || null;

    if (isLive && profile) {
      if (qs('#adminProfileAvatar')) qs('#adminProfileAvatar').textContent = initials(profile.full_name);
      if (qs('#adminProfileName')) qs('#adminProfileName').textContent = profile.full_name;
      if (qs('#adminProfileRole')) qs('#adminProfileRole').textContent = 'Verified Supabase Admin';
      if (qs('#adminBannerText')) {
        qs('#adminBannerText').innerHTML = '<strong>Connected to Supabase Admin Mode</strong> — Moderation actions save directly to PostgreSQL via Row Level Security.';
      }
      if (qs('#adminResetDemoBtn')) qs('#adminResetDemoBtn').hidden = true;
      if (qs('#adminSignOutBtn')) qs('#adminSignOutBtn').hidden = false;
    }

    switchSection(state.activeSection || 'overview');
  }

  function showGateScreen(mode, info) {
    var gate = qs('#adminAuthGate');
    var shell = qs('#adminShell');
    var loginBox = qs('#adminGateLoginBox');
    var deniedBox = qs('#adminGateDeniedBox');
    if (shell) shell.hidden = true;
    if (gate) gate.hidden = false;

    if (mode === 'denied') {
      if (loginBox) loginBox.hidden = true;
      if (deniedBox) deniedBox.hidden = false;
      if (qs('#adminGateUserEmail')) qs('#adminGateUserEmail').textContent = (info?.email || '') + ' (' + (info?.role || 'user') + ')';
    } else {
      if (deniedBox) deniedBox.hidden = true;
      if (loginBox) loginBox.hidden = false;
    }
  }

  async function initAdminGate() {
    var env = (typeof window !== 'undefined' && window.__RR_SUPABASE_ENV__) || {};
    sbState.url = String(env.url || '').replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
    sbState.anonKey = String(env.anonKey || '').trim();
    sbState.configured = Boolean(env.configured && sbState.url && sbState.anonKey);

    if (!sbState.configured) {
      unlockAdminShell(false, null);
      return;
    }

    showGateScreen('login');
    var token = readSbAccessToken();
    try {
      var check = await verifyAdminSessionWithToken(token);
      if (check.status === 'admin') {
        await hydrateLiveAdminData();
        unlockAdminShell(true, check.profile);
      } else if (check.status === 'denied') {
        showGateScreen('denied', check);
      } else {
        showGateScreen('login');
      }
    } catch (e) {
      showGateScreen('login');
    }

    qs('#adminGateForm')?.addEventListener('submit', async function (e) {
      e.preventDefault();
      var errEl = qs('#adminGateError');
      var email = qs('#adminGateEmail')?.value.trim();
      var password = qs('#adminGatePassword')?.value || '';
      if (errEl) errEl.hidden = true;
      if (!email || !password) return;

      var submitBtn = qs('#adminGateSubmit');
      if (submitBtn) submitBtn.disabled = true;
      try {
        var authRes = await fetch(sbState.url + '/auth/v1/token?grant_type=password', {
          method: 'POST',
          headers: { apikey: sbState.anonKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email, password: password })
        });
        var authData = await authRes.json();
        if (!authRes.ok || !authData.access_token) {
          throw new Error(authData.error_description || authData.msg || 'Invalid admin credentials.');
        }

        var key = getSbStorageKey();
        if (key) {
          try { localStorage.setItem(key, JSON.stringify(authData)); } catch (err) {}
        }

        var check = await verifyAdminSessionWithToken(authData.access_token);
        if (check.status !== 'admin') {
          showGateScreen('denied', check);
          return;
        }
        await hydrateLiveAdminData();
        unlockAdminShell(true, check.profile);
      } catch (err) {
        if (errEl) {
          errEl.textContent = err.message || 'Admin sign-in failed.';
          errEl.hidden = false;
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    qs('#adminGateDemoBtn')?.addEventListener('click', function () {
      unlockAdminShell(false, null);
      showToast('Opened offline frontend demo preview.', 'info');
    });

    function signOutAdmin() {
      var tok = sbState.accessToken || readSbAccessToken();
      if (tok && sbState.url) {
        fetch(sbState.url + '/auth/v1/logout', {
          method: 'POST',
          headers: { apikey: sbState.anonKey, Authorization: 'Bearer ' + tok }
        }).catch(function () {});
      }
      clearSbSession();
      window.location.reload();
    }

    qs('#adminGateSignOutBtn')?.addEventListener('click', signOutAdmin);
    qs('#adminSignOutBtn')?.addEventListener('click', signOutAdmin);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var fy = qs('#adminFooterYear');
    if (fy) fy.textContent = String(new Date().getFullYear());
    applyTheme(getStoredTheme());
    bindEvents();
    initAdminGate();
  });
})();
