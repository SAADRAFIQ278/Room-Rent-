/**
 * RoomRent — Classic Script Supabase Auth Controller for file://
 * Runs ONLY when ES module scripts are blocked (window.__RR_AUTH_READY is falsy).
 * Uses real Supabase Auth REST endpoints via window.__RR_SUPABASE_ENV__.
 */
(function () {
  'use strict';

  function initAuthFallback() {
    if (window.__RR_AUTH_READY) return;

    var qs = function (sel, root) { return (root || document).querySelector(sel); };
    var qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

    var AUTH_USER_KEY = 'rr_auth_user_v1';
    var PROFILE_KEY = 'rr_profile_v1';
    var MODE_KEY = 'rr_mode_v1';

    var env = window.__RR_SUPABASE_ENV__ || {};
    var sbUrl = String(env.url || '').replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
    var sbKey = String(env.anonKey || '').trim();
    var sbReady = Boolean(env.configured && sbUrl && sbKey);

    function getSbStorageKey() {
      if (!sbUrl) return '';
      try {
        var ref = new URL(sbUrl).hostname.split('.')[0];
        return 'sb-' + ref + '-auth-token';
      } catch (e) {
        return '';
      }
    }

    function getHomeRoute(role) {
      if (role === 'admin') return 'admin.html';
      if (role === 'host') return 'seller.html';
      return 'dashboard.html';
    }

    function getSafeNextUrl(role) {
      var params = new URLSearchParams(window.location.search);
      var next = params.get('next');
      if (next && /^[a-zA-Z0-9._-]+$/.test(next) && next !== 'auth.html') return next;
      return getHomeRoute(role);
    }

    // Theme toggle persistence on file://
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

    // Panel / tab switching
    var tabLogin = qs('#tabLogin');
    var tabSignup = qs('#tabSignup');
    var panelLogin = qs('#panelLogin');
    var panelSignup = qs('#panelSignup');
    var panelForgot = qs('#panelForgot');
    var panelRecovery = qs('#panelRecovery');
    var panelSuccess = qs('#panelSuccess');

    function showPanel(which) {
      var isLogin = which === 'login';
      var isSignup = which === 'signup';
      var isForgot = which === 'forgot';
      var isRecovery = which === 'recovery';

      if (tabLogin) { tabLogin.classList.toggle('is-active', isLogin); tabLogin.setAttribute('aria-selected', String(isLogin)); }
      if (tabSignup) { tabSignup.classList.toggle('is-active', isSignup); tabSignup.setAttribute('aria-selected', String(isSignup)); }

      if (panelLogin) panelLogin.hidden = !isLogin;
      if (panelSignup) panelSignup.hidden = !isSignup;
      if (panelForgot) panelForgot.hidden = !isForgot;
      if (panelRecovery) panelRecovery.hidden = !isRecovery;
      if (panelSuccess) panelSuccess.hidden = true;
    }

    tabLogin?.addEventListener('click', function () { showPanel('login'); });
    tabSignup?.addEventListener('click', function () { showPanel('signup'); });
    qsa('[data-switch-to]').forEach(function (b) {
      b.addEventListener('click', function () { showPanel(b.dataset.switchTo); });
    });

    function handleHash() {
      var h = window.location.hash || '';
      if (h.indexOf('type=recovery') !== -1 || h === '#recovery') showPanel('recovery');
      else if (h === '#signup') showPanel('signup');
      else showPanel('login');
    }
    window.addEventListener('hashchange', handleHash);
    handleHash();

    // Password show/hide toggles
    qsa('.auth-pw-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var inp = qs('#' + btn.dataset.target);
        if (!inp) return;
        var isPw = inp.type === 'password';
        inp.type = isPw ? 'text' : 'password';
        var icon = btn.querySelector('i');
        if (icon) icon.className = isPw ? 'bi bi-eye-slash' : 'bi bi-eye';
      });
    });

    // Password rule indicators
    var PW_RULES = {
      length: function (v) { return v.length >= 8; },
      upper: function (v) { return /[A-Z]/.test(v); },
      number: function (v) { return /\d/.test(v); },
      special: function (v) { return /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(v); }
    };
    function allPwReqsMet(v) {
      return PW_RULES.length(v) && PW_RULES.upper(v) && PW_RULES.number(v) && PW_RULES.special(v);
    }
    qs('#signupPassword')?.addEventListener('input', function (e) {
      Object.keys(PW_RULES).forEach(function (rule) {
        var item = qs('[data-req="' + rule + '"]');
        if (!item) return;
        var met = PW_RULES[rule](e.target.value);
        item.classList.toggle('is-met', met);
        var icon = item.querySelector('i');
        if (icon) icon.className = met ? 'bi bi-check-circle-fill' : 'bi bi-circle';
      });
    });

    function isValidEmail(val) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(val || '').trim());
    }
    function setError(inp, errEl, msg) {
      if (inp) { inp.classList.add('is-invalid'); inp.setAttribute('aria-invalid', 'true'); }
      if (errEl) { errEl.textContent = msg; errEl.hidden = false; }
    }
    function clearErr(inp, errEl) {
      if (inp) { inp.classList.remove('is-invalid'); inp.removeAttribute('aria-invalid'); }
      if (errEl) errEl.hidden = true;
    }
    function setBusy(btn, busy) {
      if (!btn) return;
      btn.disabled = busy;
      var txt = qs('.auth-submit__text', btn);
      var sp = qs('.auth-submit__spinner', btn);
      if (txt) txt.style.opacity = busy ? '0' : '1';
      if (sp) sp.hidden = !busy;
    }
    function showBoxErr(el, msg) {
      if (!el) return;
      el.textContent = msg;
      el.hidden = false;
    }

    function syncSession(authData, profileRow) {
      var userObj = authData.user || {};
      var fullName = (profileRow && profileRow.full_name) || (userObj.user_metadata && userObj.user_metadata.full_name) || (userObj.email || '').split('@')[0] || 'RoomRent User';
      var role = (profileRow && profileRow.role) || ((userObj.user_metadata && userObj.user_metadata.role === 'host') ? 'host' : 'student');
      var key = getSbStorageKey();
      try {
        if (key && authData.access_token) localStorage.setItem(key, JSON.stringify(authData));
        localStorage.removeItem('rr_demo_session_v1');
        localStorage.removeItem('rr_demo_accounts_v1');
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify({
          id: userObj.id,
          name: fullName,
          email: userObj.email,
          role: role,
          verificationStatus: (profileRow && profileRow.verification_status) || 'unverified',
          accountStatus: (profileRow && profileRow.account_status) || 'active',
          provider: 'supabase',
          ts: Date.now()
        }));
        localStorage.setItem(PROFILE_KEY, JSON.stringify({
          name: fullName,
          email: userObj.email,
          phone: (profileRow && profileRow.phone) || '',
          university: (profileRow && profileRow.university) || '',
          city: (profileRow && profileRow.city) || '',
          role: role
        }));
        localStorage.setItem(MODE_KEY, JSON.stringify(role === 'host' ? 'seller' : 'buyer'));
      } catch (e) {}
      return { name: fullName, email: userObj.email, role: role };
    }

    async function fetchProfile(userId, token) {
      var res = await fetch(sbUrl + '/rest/v1/profiles?id=eq.' + encodeURIComponent(userId) + '&select=*', {
        headers: { apikey: sbKey, Authorization: 'Bearer ' + token }
      });
      if (!res.ok) return null;
      var rows = await res.json();
      return Array.isArray(rows) ? rows[0] : null;
    }

    function showSuccessAndRedirect(name, role) {
      var targetUrl = getSafeNextUrl(role);
      if (panelLogin) panelLogin.hidden = true;
      if (panelSignup) panelSignup.hidden = true;
      if (panelForgot) panelForgot.hidden = true;
      if (panelRecovery) panelRecovery.hidden = true;
      if (panelSuccess) panelSuccess.hidden = false;
      if (qs('#successTitle')) qs('#successTitle').textContent = 'Welcome' + (name ? ', ' + name.split(' ')[0] : '') + '!';
      if (qs('#successBackBtn')) qs('#successBackBtn').setAttribute('href', targetUrl);
      requestAnimationFrame(function () { if (qs('#successBar')) qs('#successBar').style.width = '100%'; });
      setTimeout(function () { window.location.href = targetUrl; }, 1000);
    }

    // Redirect immediately if already authenticated
    (async function checkExistingSession() {
      if (!sbReady) return;
      var key = getSbStorageKey();
      var raw = '';
      try { raw = key ? (localStorage.getItem(key) || '') : ''; } catch (e) {}
      if (!raw) return;
      try {
        var parsed = JSON.parse(raw);
        var tok = parsed.access_token || (parsed.currentSession && parsed.currentSession.access_token);
        if (!tok) return;
        var uRes = await fetch(sbUrl + '/auth/v1/user', { headers: { apikey: sbKey, Authorization: 'Bearer ' + tok } });
        if (!uRes.ok) return;
        var authUser = await uRes.json();
        var prof = await fetchProfile(authUser.id, tok);
        if (prof && prof.account_status === 'suspended') return;
        var synced = syncSession({ access_token: tok, user: authUser }, prof);
        window.location.replace(getSafeNextUrl(synced.role));
      } catch (e) {}
    })();

    // Sign In
    var pendingEmail = '';
    var loginForm = qs('#loginForm');
    if (loginForm) {
      var lEmail = qs('#loginEmail');
      var lPw = qs('#loginPassword');
      var lEmailErr = qs('#loginEmailErr');
      var lPwErr = qs('#loginPwErr');
      var lErr = qs('#loginError');
      var lResend = qs('#loginResendBtn');

      lEmail?.addEventListener('input', function () { clearErr(lEmail, lEmailErr); });
      lPw?.addEventListener('input', function () { clearErr(lPw, lPwErr); });

      lResend?.addEventListener('click', async function () {
        var target = pendingEmail || (lEmail ? lEmail.value.trim() : '');
        if (!target || !sbReady) return;
        lResend.disabled = true;
        try {
          var r = await fetch(sbUrl + '/auth/v1/resend', {
            method: 'POST',
            headers: { apikey: sbKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'signup', email: target })
          });
          if (!r.ok) throw new Error('Could not resend confirmation email.');
          lResend.textContent = 'Confirmation email resent to ' + target;
        } catch (err) {
          showBoxErr(lErr, err.message);
          lResend.disabled = false;
        }
      });

      loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (lErr) lErr.hidden = true;
        if (lResend) lResend.hidden = true;

        var em = lEmail ? lEmail.value.trim().toLowerCase() : '';
        var pw = lPw ? lPw.value : '';
        var ok = true;
        if (!em || !isValidEmail(em)) { setError(lEmail, lEmailErr, !em ? 'Please enter your email address.' : 'Please enter a valid email address.'); ok = false; }
        if (!pw) { setError(lPw, lPwErr, 'Please enter your password.'); ok = false; }
        if (!ok) return;
        if (!sbReady) { showBoxErr(lErr, 'Supabase configuration is missing.'); return; }

        var btn = qs('#loginSubmit');
        setBusy(btn, true);
        try {
          var res = await fetch(sbUrl + '/auth/v1/token?grant_type=password', {
            method: 'POST',
            headers: { apikey: sbKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: em, password: pw })
          });
          var data = await res.json();
          if (!res.ok || !data.access_token) {
            var msg = data.error_description || data.msg || data.message || 'Invalid login credentials.';
            if (/email not confirmed/i.test(msg)) {
              pendingEmail = em;
              if (lResend) lResend.hidden = false;
              msg = 'Please confirm your email address using the link sent to your inbox before signing in.';
            }
            throw new Error(msg);
          }
          var prof = await fetchProfile(data.user.id, data.access_token);
          if (prof && prof.account_status === 'suspended') {
            throw new Error('Your account has been suspended by an administrator.');
          }
          var synced = syncSession(data, prof);
          showSuccessAndRedirect(synced.name, synced.role);
        } catch (err) {
          showBoxErr(lErr, err.message || 'Unable to sign in.');
          setBusy(btn, false);
        }
      });
    }

    // Create Account
    var signupForm = qs('#signupForm');
    if (signupForm) {
      var sName = qs('#signupName');
      var sEmail = qs('#signupEmail');
      var sPw = qs('#signupPassword');
      var sConf = qs('#signupConfirm');
      var sNameErr = qs('#signupNameErr');
      var sEmailErr = qs('#signupEmailErr');
      var sPwErr = qs('#signupPwErr');
      var sConfErr = qs('#signupConfirmErr');
      var sErr = qs('#signupError');
      var sSuc = qs('#signupSuccess');
      var sResend = qs('#signupResendBtn');

      sName?.addEventListener('input', function () { clearErr(sName, sNameErr); });
      sEmail?.addEventListener('input', function () { clearErr(sEmail, sEmailErr); });
      sPw?.addEventListener('input', function () { clearErr(sPw, sPwErr); });
      sConf?.addEventListener('input', function () { clearErr(sConf, sConfErr); });

      sResend?.addEventListener('click', async function () {
        var target = pendingEmail || (sEmail ? sEmail.value.trim() : '');
        if (!target || !sbReady) return;
        sResend.disabled = true;
        try {
          var r = await fetch(sbUrl + '/auth/v1/resend', {
            method: 'POST',
            headers: { apikey: sbKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'signup', email: target })
          });
          if (!r.ok) throw new Error('Could not resend confirmation email.');
          sResend.textContent = 'Confirmation email resent to ' + target;
        } catch (err) {
          showBoxErr(sErr, err.message);
          sResend.disabled = false;
        }
      });

      signupForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (sErr) sErr.hidden = true;
        if (sSuc) sSuc.hidden = true;
        if (sResend) sResend.hidden = true;

        var nm = sName ? sName.value.trim() : '';
        var em = sEmail ? sEmail.value.trim().toLowerCase() : '';
        var pw = sPw ? sPw.value : '';
        var cf = sConf ? sConf.value : '';
        var role = qs('#signupRole') && qs('#signupRole').value === 'host' ? 'host' : 'student';

        var ok = true;
        if (nm.length < 2) { setError(sName, sNameErr, 'Please enter your full name (at least 2 characters).'); ok = false; }
        if (!em || !isValidEmail(em)) { setError(sEmail, sEmailErr, !em ? 'Please enter your email address.' : 'Please enter a valid email address.'); ok = false; }
        if (!pw || !allPwReqsMet(pw)) { setError(sPw, sPwErr, 'Password does not meet all requirements.'); ok = false; }
        if (!cf || cf !== pw) { setError(sConf, sConfErr, !cf ? 'Please confirm your password.' : 'Passwords do not match.'); ok = false; }
        if (!ok) return;
        if (!sbReady) { showBoxErr(sErr, 'Supabase configuration is missing.'); return; }

        var btn = qs('#signupSubmit');
        setBusy(btn, true);
        try {
          var res = await fetch(sbUrl + '/auth/v1/signup', {
            method: 'POST',
            headers: { apikey: sbKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: em,
              password: pw,
              data: { full_name: nm, role: role }
            })
          });
          var data = await res.json();
          if (!res.ok) {
            var msg = data.msg || data.error_description || data.message || 'Could not create account.';
            if (/rate limit/i.test(msg)) {
              msg = 'Email rate limit reached on Supabase default mailer. Wait a few minutes or disable Confirm email in Supabase Auth settings.';
            }
            throw new Error(msg);
          }
          if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
            throw new Error('An account with this email is already registered. Please sign in.');
          }
          if (data.access_token && data.user) {
            var prof = await fetchProfile(data.user.id, data.access_token);
            var synced = syncSession(data, prof);
            showSuccessAndRedirect(synced.name, synced.role);
            return;
          }
          pendingEmail = em;
          if (sSuc) {
            sSuc.textContent = 'Account created for ' + em + '! Check your inbox to confirm your email before signing in.';
            sSuc.hidden = false;
          }
          if (sResend) sResend.hidden = false;
          setBusy(btn, false);
        } catch (err) {
          showBoxErr(sErr, err.message || 'Could not create account.');
          setBusy(btn, false);
        }
      });
    }

    // Forgot Password
    var forgotForm = qs('#forgotForm');
    if (forgotForm) {
      var fEmail = qs('#forgotEmail');
      var fEmailErr = qs('#forgotEmailErr');
      var fErr = qs('#forgotError');
      var fSuc = qs('#forgotSuccess');

      qs('#forgotPwLink')?.addEventListener('click', function (e) {
        e.preventDefault();
        if (fErr) fErr.hidden = true;
        if (fSuc) fSuc.hidden = true;
        clearErr(fEmail, fEmailErr);
        var typed = qs('#loginEmail') ? qs('#loginEmail').value.trim() : '';
        if (fEmail && typed && !fEmail.value) fEmail.value = typed;
        showPanel('forgot');
      });

      forgotForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (fErr) fErr.hidden = true;
        if (fSuc) fSuc.hidden = true;
        var em = fEmail ? fEmail.value.trim().toLowerCase() : '';
        if (!em || !isValidEmail(em)) {
          setError(fEmail, fEmailErr, 'Please enter a valid email address.');
          return;
        }
        var btn = qs('#forgotSubmit');
        setBusy(btn, true);
        try {
          var res = await fetch(sbUrl + '/auth/v1/recover', {
            method: 'POST',
            headers: { apikey: sbKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: em })
          });
          var data = await res.json().catch(function () { return {}; });
          if (!res.ok) throw new Error(data.msg || data.message || 'Could not send reset email.');
          if (fSuc) {
            fSuc.textContent = 'Password reset link sent to ' + em + '. Check your email inbox.';
            fSuc.hidden = false;
          }
        } catch (err) {
          showBoxErr(fErr, err.message);
        } finally {
          setBusy(btn, false);
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAuthFallback);
  } else {
    initAuthFallback();
  }
})();
