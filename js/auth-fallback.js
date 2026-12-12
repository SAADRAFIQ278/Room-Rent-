/**
 * RoomRent — Classic Script Fallback for auth.html on file://
 * Runs ONLY when ES module scripts are blocked (e.g. opening auth.html via file://).
 */
(function () {
  'use strict';

  function initAuthFallback() {
    if (window.__RR_AUTH_READY) return;

    var qs = function (sel, root) { return (root || document).querySelector(sel); };
    var qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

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

    var SESSION_KEY  = 'rr_demo_session_v1';
    var ACCOUNTS_KEY = 'rr_demo_accounts_v1';

    function demoHash(str) {
      var h = 5381;
      for (var i = 0; i < str.length; i++) h = (h * 33) ^ str.charCodeAt(i);
      return (h >>> 0).toString(36);
    }

    function readAccounts() {
      try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]'); } catch (e) { return []; }
    }
    function writeAccounts(accs) {
      try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accs)); } catch (e) {}
    }
    function ensureDemoAccount() {
      var accs = readAccounts();
      if (!accs.some(function (a) { return a.email.toLowerCase() === 'demo@roomrent.pk'; })) {
        accs.unshift({ name: 'Demo Student', email: 'demo@roomrent.pk', pwHash: demoHash('Demo1234!') });
        writeAccounts(accs);
      }
      return accs;
    }
    function getUser() {
      try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
    }
    function writeSession(user) {
      try { localStorage.setItem(SESSION_KEY, JSON.stringify({ name: user.name, email: user.email, remember: !!user.remember, ts: Date.now() })); } catch (e) {}
    }
    function getDashboardUrl() {
      try {
        var mode = JSON.parse(localStorage.getItem('rr_mode_v1') || '"buyer"');
        return mode === 'seller' ? 'seller.html' : 'dashboard.html';
      } catch (e) { return 'dashboard.html'; }
    }

    if (getUser()) {
      window.location.replace(getDashboardUrl());
      return;
    }

    var TAB_LOGIN = qs('#tabLogin');
    var TAB_SIGNUP = qs('#tabSignup');
    var PANEL_LOGIN = qs('#panelLogin');
    var PANEL_SIGNUP = qs('#panelSignup');
    var PANEL_FORGOT = qs('#panelForgot');
    var PANEL_SUCCESS = qs('#panelSuccess');

    function showPanel(which) {
      var isLogin = which === 'login';
      var isSignup = which === 'signup';
      var isForgot = which === 'forgot';
      if (TAB_LOGIN) { TAB_LOGIN.classList.toggle('is-active', isLogin); TAB_LOGIN.setAttribute('aria-selected', String(isLogin)); }
      if (TAB_SIGNUP) { TAB_SIGNUP.classList.toggle('is-active', isSignup); TAB_SIGNUP.setAttribute('aria-selected', String(isSignup)); }
      if (PANEL_LOGIN) PANEL_LOGIN.hidden = !isLogin;
      if (PANEL_SIGNUP) PANEL_SIGNUP.hidden = !isSignup;
      if (PANEL_FORGOT) PANEL_FORGOT.hidden = !isForgot;
      if (PANEL_SUCCESS) PANEL_SUCCESS.hidden = true;
    }

    TAB_LOGIN?.addEventListener('click', function () { showPanel('login'); });
    TAB_SIGNUP?.addEventListener('click', function () { showPanel('signup'); });
    qsa('[data-switch-to]').forEach(function (b) {
      b.addEventListener('click', function () { showPanel(b.dataset.switchTo); });
    });
    if (window.location.hash === '#signup') showPanel('signup');

    qsa('.auth-pw-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var inp = qs('#' + btn.dataset.target);
        if (!inp) return;
        var isPw = inp.type === 'password';
        inp.type = isPw ? 'text' : 'password';
        var ic = qs('i', btn);
        if (ic) ic.className = isPw ? 'bi bi-eye-slash' : 'bi bi-eye';
      });
    });

    var PW_RULES = {
      length: function (pw) { return pw.length >= 8; },
      upper: function (pw) { return /[A-Z]/.test(pw); },
      number: function (pw) { return /\d/.test(pw); },
      special: function (pw) { return /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pw); }
    };
    function allPwReqsMet(v) {
      return PW_RULES.length(v) && PW_RULES.upper(v) && PW_RULES.number(v) && PW_RULES.special(v);
    }
    function isValidEmail(v) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());
    }
    function setError(inp, errEl, msg) {
      if (inp) { inp.classList.add('is-invalid'); inp.classList.remove('is-valid'); inp.setAttribute('aria-invalid', 'true'); }
      if (errEl) { errEl.textContent = msg; errEl.hidden = false; }
    }
    function clearState(inp, errEl) {
      if (inp) { inp.classList.remove('is-invalid', 'is-valid'); inp.removeAttribute('aria-invalid'); }
      if (errEl) errEl.hidden = true;
    }

    var spPw = qs('#signupPassword');
    spPw?.addEventListener('input', function () {
      qsa('.pw-req').forEach(function (item) {
        var met = PW_RULES[item.dataset.req] ? PW_RULES[item.dataset.req](spPw.value) : false;
        item.classList.toggle('is-met', met);
        var ic = qs('.pw-req__icon', item);
        if (ic) ic.className = met ? 'bi bi-check-circle-fill pw-req__icon' : 'bi bi-circle pw-req__icon';
      });
    });

    function showSuccess(name) {
      var targetUrl = getDashboardUrl();
      if (PANEL_LOGIN) PANEL_LOGIN.hidden = true;
      if (PANEL_SIGNUP) PANEL_SIGNUP.hidden = true;
      if (PANEL_FORGOT) PANEL_FORGOT.hidden = true;
      if (PANEL_SUCCESS) PANEL_SUCCESS.hidden = false;
      var title = qs('#successTitle');
      var sub = qs('#successSub');
      var bar = qs('#successBar');
      var back = qs('#successBackBtn');
      if (title) title.textContent = 'Welcome' + (name ? ', ' + name.split(' ')[0] : '') + '!';
      if (sub) sub.textContent = 'Redirecting to your RoomRent dashboard in a moment…';
      if (back) back.setAttribute('href', targetUrl);
      requestAnimationFrame(function () { if (bar) bar.style.width = '100%'; });
      setTimeout(function () { window.location.href = targetUrl; }, 1600);
    }

    var loginForm = qs('#loginForm');
    if (loginForm) {
      var lEmail = qs('#loginEmail'), lPw = qs('#loginPassword'), lEmailErr = qs('#loginEmailErr'), lPwErr = qs('#loginPwErr'), lErr = qs('#loginError');
      lEmail?.addEventListener('input', function () { clearState(lEmail, lEmailErr); });
      lPw?.addEventListener('input', function () { clearState(lPw, lPwErr); });
      loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (lErr) lErr.hidden = true;
        var em = lEmail.value.trim(), pw = lPw.value, ok = true;
        if (!em || !isValidEmail(em)) { setError(lEmail, lEmailErr, !em ? 'Please enter your email address.' : 'Please enter a valid email address.'); ok = false; }
        if (!pw) { setError(lPw, lPwErr, 'Please enter your password.'); ok = false; }
        if (!ok) return;
        var accs = ensureDemoAccount();
        var match = accs.find(function (a) { return a.email.toLowerCase() === em.toLowerCase() && a.pwHash === demoHash(pw); });
        if (!match) {
          if (lErr) { lErr.textContent = 'Email or password is incorrect. Try demo@roomrent.pk / Demo1234!'; lErr.hidden = false; }
          return;
        }
        writeSession({ name: match.name, email: match.email, remember: !!(qs('#loginRemember')?.checked) });
        showSuccess(match.name);
      });
    }

    var signupForm = qs('#signupForm');
    if (signupForm) {
      var sName = qs('#signupName'), sEmail = qs('#signupEmail'), sPw = qs('#signupPassword'), sConf = qs('#signupConfirm');
      var sNameErr = qs('#signupNameErr'), sEmailErr = qs('#signupEmailErr'), sPwErr = qs('#signupPwErr'), sConfErr = qs('#signupConfirmErr'), sErr = qs('#signupError');
      sName?.addEventListener('input', function () { clearState(sName, sNameErr); });
      sEmail?.addEventListener('input', function () { clearState(sEmail, sEmailErr); });
      sPw?.addEventListener('input', function () { clearState(sPw, sPwErr); });
      sConf?.addEventListener('input', function () { clearState(sConf, sConfErr); });
      signupForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (sErr) sErr.hidden = true;
        var nm = sName.value.trim(), em = sEmail.value.trim(), pw = sPw.value, cf = sConf.value, ok = true;
        if (nm.length < 2) { setError(sName, sNameErr, 'Please enter your full name (at least 2 characters).'); ok = false; }
        if (!em || !isValidEmail(em)) { setError(sEmail, sEmailErr, !em ? 'Please enter your email address.' : 'Please enter a valid email address.'); ok = false; }
        if (!pw || !allPwReqsMet(pw)) { setError(sPw, sPwErr, !pw ? 'Please create a password.' : 'Password does not meet all requirements.'); ok = false; }
        if (!cf || cf !== pw) { setError(sConf, sConfErr, !cf ? 'Please confirm your password.' : 'Passwords do not match.'); ok = false; }
        if (!ok) return;
        var accs = ensureDemoAccount();
        if (accs.some(function (a) { return a.email.toLowerCase() === em.toLowerCase(); })) {
          if (sErr) { sErr.textContent = 'An account with this email already exists.'; sErr.hidden = false; }
          return;
        }
        var acc = { name: nm, email: em.toLowerCase(), pwHash: demoHash(pw) };
        accs.push(acc);
        writeAccounts(accs);
        writeSession({ name: acc.name, email: acc.email });
        showSuccess(acc.name);
      });
    }

    var fEmail = qs('#forgotEmail'), fPw = qs('#forgotNewPw'), fConf = qs('#forgotConfirmPw');
    var fEmailErr = qs('#forgotEmailErr'), fPwErr = qs('#forgotNewPwErr'), fConfErr = qs('#forgotConfirmPwErr');
    var fErr = qs('#forgotError'), fSuc = qs('#forgotSuccess');
    qs('#forgotPwLink')?.addEventListener('click', function (e) {
      e.preventDefault();
      if (fErr) fErr.hidden = true;
      if (fSuc) fSuc.hidden = true;
      clearState(fEmail, fEmailErr); clearState(fPw, fPwErr); clearState(fConf, fConfErr);
      var typed = qs('#loginEmail')?.value.trim();
      if (fEmail && typed && !fEmail.value) fEmail.value = typed;
      showPanel('forgot');
    });
    [ [fEmail, fEmailErr], [fPw, fPwErr], [fConf, fConfErr] ].forEach(function (pair) {
      pair[0]?.addEventListener('input', function () { clearState(pair[0], pair[1]); });
    });
    qs('#forgotForm')?.addEventListener('submit', function (e) {
      e.preventDefault();
      if (fErr) fErr.hidden = true;
      if (fSuc) fSuc.hidden = true;
      var em = fEmail.value.trim(), pw = fPw.value, cf = fConf.value, ok = true;
      if (!em || !isValidEmail(em)) { setError(fEmail, fEmailErr, !em ? 'Please enter your account email address.' : 'Please enter a valid email address.'); ok = false; }
      if (!pw || !allPwReqsMet(pw)) { setError(fPw, fPwErr, !pw ? 'Please enter a new password.' : 'Password needs 8+ chars, 1 uppercase, 1 number & 1 special symbol.'); ok = false; }
      if (!cf || cf !== pw) { setError(fConf, fConfErr, !cf ? 'Please confirm your new password.' : 'Passwords do not match.'); ok = false; }
      if (!ok) return;
      var accs = ensureDemoAccount();
      var idx = accs.findIndex(function (a) { return a.email.toLowerCase() === em.toLowerCase(); });
      if (idx === -1) {
        if (fErr) { fErr.textContent = 'No demo account found with that email. Try demo@roomrent.pk or create a new account.'; fErr.hidden = false; }
        return;
      }
      accs[idx].pwHash = demoHash(pw);
      writeAccounts(accs);
      if (fSuc) { fSuc.textContent = 'Demo password updated for ' + accs[idx].email + '! You can now sign in with your new password.'; fSuc.hidden = false; }
      var le = qs('#loginEmail'); if (le) le.value = accs[idx].email;
      fPw.value = ''; fConf.value = '';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAuthFallback);
  } else {
    initAuthFallback();
  }
})();
