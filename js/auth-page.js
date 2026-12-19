/**
 * RoomRent — Auth Page Controller (Real Supabase Authentication)
 */

import {
  getUser,
  getHomeRouteForRole,
  loginWithEmail,
  signupWithEmail,
  resendSignupConfirmation,
  requestPasswordReset,
  updateRecoveredPassword,
  refreshSupabaseAuthUser
} from './auth.js';
import { loadSupabaseEnv } from './supabase-client.js';
import { initPublicTheme } from './theme.js';

'use strict';

window.__RR_AUTH_READY = true;

const qs = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

const TAB_LOGIN = qs('#tabLogin');
const TAB_SIGNUP = qs('#tabSignup');
const PANEL_LOGIN = qs('#panelLogin');
const PANEL_SIGNUP = qs('#panelSignup');
const PANEL_FORGOT = qs('#panelForgot');
const PANEL_RECOVERY = qs('#panelRecovery');
const PANEL_SUCCESS = qs('#panelSuccess');

function getSafeNextUrl(role) {
  const params = new URLSearchParams(window.location.search);
  const next = params.get('next');
  if (next && /^[a-zA-Z0-9._-]+$/.test(next) && next !== 'auth.html') {
    if (next === 'admin.html' && role !== 'admin') return getHomeRouteForRole(role);
    if (next === 'seller.html' && role !== 'host' && role !== 'admin') return getHomeRouteForRole(role);
    return next;
  }
  return getHomeRouteForRole(role);
}

function showPanel(which) {
  const isLogin = which === 'login';
  const isSignup = which === 'signup';
  const isForgot = which === 'forgot';
  const isRecovery = which === 'recovery';

  TAB_LOGIN?.classList.toggle('is-active', isLogin);
  TAB_SIGNUP?.classList.toggle('is-active', isSignup);
  TAB_LOGIN?.setAttribute('aria-selected', String(isLogin));
  TAB_SIGNUP?.setAttribute('aria-selected', String(isSignup));

  if (PANEL_LOGIN) PANEL_LOGIN.hidden = !isLogin;
  if (PANEL_SIGNUP) PANEL_SIGNUP.hidden = !isSignup;
  if (PANEL_FORGOT) PANEL_FORGOT.hidden = !isForgot;
  if (PANEL_RECOVERY) PANEL_RECOVERY.hidden = !isRecovery;
  if (PANEL_SUCCESS) PANEL_SUCCESS.hidden = true;

  const activePanel = isSignup
    ? PANEL_SIGNUP
    : (isForgot ? PANEL_FORGOT : (isRecovery ? PANEL_RECOVERY : PANEL_LOGIN));
  const firstInput = qs('input', activePanel);
  setTimeout(() => firstInput?.focus(), 60);
}

TAB_LOGIN?.addEventListener('click', () => showPanel('login'));
TAB_SIGNUP?.addEventListener('click', () => showPanel('signup'));

qsa('[data-switch-to]').forEach(btn => {
  btn.addEventListener('click', () => showPanel(btn.dataset.switchTo));
});

function isRecoveryUrl() {
  const h = window.location.hash || '';
  const s = window.location.search || '';
  return h.includes('type=recovery') || h === '#recovery' || s.includes('type=recovery');
}

let recoveryActive = isRecoveryUrl();

function handleHash() {
  if (isRecoveryUrl()) recoveryActive = true;
  if (recoveryActive) showPanel('recovery');
  else if (window.location.hash === '#signup') showPanel('signup');
  else showPanel('login');
}
window.addEventListener('hashchange', handleHash);
window.addEventListener('rr:passwordrecovery', () => {
  recoveryActive = true;
  showPanel('recovery');
});
handleHash();

(async () => {
  await loadSupabaseEnv();
  const synced = await refreshSupabaseAuthUser().catch(() => getUser());
  if (synced && !recoveryActive && !isRecoveryUrl()) {
    window.location.replace(getSafeNextUrl(synced.role));
  }
})();

document.addEventListener('DOMContentLoaded', () => {
  initPublicTheme();
  if (typeof window !== 'undefined' && window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.gsap.fromTo('#authCard',
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform' }
    );
  }
});

/* ----------------------------------------------------------------
   Show/hide password toggles
---------------------------------------------------------------- */
qsa('.auth-pw-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = qs(`#${btn.dataset.target}`);
    if (!input) return;
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    const icon = btn.querySelector('i');
    if (icon) icon.className = isPassword ? 'bi bi-eye-slash' : 'bi bi-eye';
    btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
  });
});

/* ----------------------------------------------------------------
   Validation helpers
---------------------------------------------------------------- */
const PW_RULES = {
  length: v => v.length >= 8,
  upper: v => /[A-Z]/.test(v),
  number: v => /\d/.test(v),
  special: v => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(v)
};

function updatePwReqs(value) {
  Object.entries(PW_RULES).forEach(([rule, fn]) => {
    const item = qs(`[data-req="${rule}"]`);
    if (!item) return;
    const met = fn(value);
    item.classList.toggle('is-met', met);
    const icon = item.querySelector('i');
    if (icon) icon.className = met ? 'bi bi-check-circle-fill' : 'bi bi-circle';
  });
}

function allPwReqsMet(value) {
  return Object.values(PW_RULES).every(fn => fn(value));
}

qs('#signupPassword')?.addEventListener('input', (e) => updatePwReqs(e.target.value));

function setError(inputEl, errorEl, message) {
  inputEl.classList.add('is-invalid');
  inputEl.classList.remove('is-valid');
  inputEl.setAttribute('aria-invalid', 'true');
  errorEl.textContent = message;
  errorEl.hidden = false;
}

function setValid(inputEl, errorEl) {
  inputEl.classList.remove('is-invalid');
  inputEl.classList.add('is-valid');
  inputEl.setAttribute('aria-invalid', 'false');
  errorEl.hidden = true;
}

function clearState(inputEl, errorEl) {
  inputEl.classList.remove('is-invalid', 'is-valid');
  inputEl.removeAttribute('aria-invalid');
  if (errorEl) errorEl.hidden = true;
}

function isValidEmail(val) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val.trim());
}

function setFormBusy(submitBtn, busy) {
  if (!submitBtn) return;
  submitBtn.disabled = busy;
  const text = qs('.auth-submit__text', submitBtn);
  const spinner = qs('.auth-submit__spinner', submitBtn);
  if (text) text.style.opacity = busy ? '0' : '1';
  if (spinner) spinner.hidden = !busy;
}

function showFormError(errorEl, message) {
  if (!errorEl) return;
  errorEl.textContent = message;
  errorEl.hidden = false;
  errorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideFormError(errorEl) {
  if (errorEl) errorEl.hidden = true;
}

function showSuccess(name, role) {
  const targetUrl = getSafeNextUrl(role);

  if (PANEL_LOGIN) PANEL_LOGIN.hidden = true;
  if (PANEL_SIGNUP) PANEL_SIGNUP.hidden = true;
  if (PANEL_FORGOT) PANEL_FORGOT.hidden = true;
  if (PANEL_RECOVERY) PANEL_RECOVERY.hidden = true;
  if (PANEL_SUCCESS) PANEL_SUCCESS.hidden = false;

  const title = qs('#successTitle');
  const sub = qs('#successSub');
  const bar = qs('#successBar');
  const backBtn = qs('#successBackBtn');

  if (title) title.textContent = `Welcome${name ? ', ' + name.split(' ')[0] : ''}!`;
  if (sub) sub.textContent = 'Redirecting to your RoomRent dashboard…';
  if (backBtn) backBtn.setAttribute('href', targetUrl);

  requestAnimationFrame(() => {
    if (bar) bar.style.width = '100%';
  });

  setTimeout(() => {
    window.location.href = targetUrl;
  }, 1100);
}

/* ----------------------------------------------------------------
   LOGIN FORM
---------------------------------------------------------------- */
let pendingResendEmail = '';
const loginForm = qs('#loginForm');

if (loginForm) {
  const emailInput = qs('#loginEmail');
  const pwInput = qs('#loginPassword');
  const emailErr = qs('#loginEmailErr');
  const pwErr = qs('#loginPwErr');
  const resendBtn = qs('#loginResendBtn');

  emailInput?.addEventListener('input', () => clearState(emailInput, emailErr));
  pwInput?.addEventListener('input', () => clearState(pwInput, pwErr));

  resendBtn?.addEventListener('click', async () => {
    const targetEmail = pendingResendEmail || emailInput?.value.trim();
    if (!targetEmail) return;
    resendBtn.disabled = true;
    try {
      await resendSignupConfirmation(targetEmail);
      resendBtn.textContent = `Confirmation email resent to ${targetEmail}`;
    } catch (err) {
      showFormError(qs('#loginError'), err.error || 'Could not resend confirmation email.');
      resendBtn.disabled = false;
    }
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = pwInput.value;
    const errorEl = qs('#loginError');
    const submitBtn = qs('#loginSubmit');

    hideFormError(errorEl);
    if (resendBtn) resendBtn.hidden = true;

    let valid = true;
    let firstInvalid = null;
    if (!email) { setError(emailInput, emailErr, 'Please enter your email address.'); valid = false; firstInvalid = firstInvalid || emailInput; }
    else if (!isValidEmail(email)) { setError(emailInput, emailErr, 'Please enter a valid email address.'); valid = false; firstInvalid = firstInvalid || emailInput; }
    if (!password) { setError(pwInput, pwErr, 'Please enter your password.'); valid = false; firstInvalid = firstInvalid || pwInput; }

    if (!valid) {
      firstInvalid?.focus();
      return;
    }

    setFormBusy(submitBtn, true);
    try {
      const { user } = await loginWithEmail(email, password);
      showSuccess(user.name, user.role);
    } catch (err) {
      showFormError(errorEl, err.error || 'Invalid email or password.');
      if (err.needsConfirmation && resendBtn) {
        pendingResendEmail = err.email || email;
        resendBtn.hidden = false;
      }
      setFormBusy(submitBtn, false);
    }
  });
}

/* ----------------------------------------------------------------
   SIGNUP FORM
---------------------------------------------------------------- */
const signupForm = qs('#signupForm');

if (signupForm) {
  const nameInput = qs('#signupName');
  const emailInput = qs('#signupEmail');
  const pwInput = qs('#signupPassword');
  const confirmInput = qs('#signupConfirm');
  const nameErr = qs('#signupNameErr');
  const emailErr = qs('#signupEmailErr');
  const pwErr = qs('#signupPwErr');
  const confirmErr = qs('#signupConfirmErr');
  const signupResendBtn = qs('#signupResendBtn');

  nameInput?.addEventListener('input', () => clearState(nameInput, nameErr));
  emailInput?.addEventListener('input', () => clearState(emailInput, emailErr));
  pwInput?.addEventListener('input', () => clearState(pwInput, pwErr));
  confirmInput?.addEventListener('input', () => clearState(confirmInput, confirmErr));

  signupResendBtn?.addEventListener('click', async () => {
    const targetEmail = pendingResendEmail || emailInput?.value.trim();
    if (!targetEmail) return;
    signupResendBtn.disabled = true;
    try {
      await resendSignupConfirmation(targetEmail);
      signupResendBtn.textContent = `Confirmation email resent to ${targetEmail}`;
    } catch (err) {
      showFormError(qs('#signupError'), err.error || 'Could not resend confirmation email.');
      signupResendBtn.disabled = false;
    }
  });

  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = pwInput.value;
    const confirm = confirmInput.value;
    const role = qs('#signupRole')?.value || 'student';
    const errorEl = qs('#signupError');
    const successEl = qs('#signupSuccess');
    const submitBtn = qs('#signupSubmit');

    hideFormError(errorEl);
    if (successEl) successEl.hidden = true;
    if (signupResendBtn) signupResendBtn.hidden = true;

    let valid = true;
    let firstInvalid = null;
    if (!name || name.length < 2) { setError(nameInput, nameErr, 'Please enter your full name (at least 2 characters).'); valid = false; firstInvalid = firstInvalid || nameInput; }
    if (!email) { setError(emailInput, emailErr, 'Please enter your email address.'); valid = false; firstInvalid = firstInvalid || emailInput; }
    else if (!isValidEmail(email)) { setError(emailInput, emailErr, 'Please enter a valid email address.'); valid = false; firstInvalid = firstInvalid || emailInput; }
    if (!password) { setError(pwInput, pwErr, 'Please create a password.'); valid = false; firstInvalid = firstInvalid || pwInput; }
    else if (!allPwReqsMet(password)) { setError(pwInput, pwErr, 'Password does not meet all requirements.'); valid = false; firstInvalid = firstInvalid || pwInput; }
    if (!confirm) { setError(confirmInput, confirmErr, 'Please confirm your password.'); valid = false; firstInvalid = firstInvalid || confirmInput; }
    else if (password !== confirm) { setError(confirmInput, confirmErr, 'Passwords do not match.'); valid = false; firstInvalid = firstInvalid || confirmInput; }

    if (!valid) {
      firstInvalid?.focus();
      return;
    }

    setFormBusy(submitBtn, true);
    try {
      const res = await signupWithEmail(name, email, password, role);
      if (res.requiresEmailConfirmation) {
        pendingResendEmail = res.user.email;
        if (successEl) {
          successEl.textContent = `Account created for ${res.user.email}! Please check your inbox to confirm your email before signing in.`;
          successEl.hidden = false;
        }
        if (signupResendBtn) signupResendBtn.hidden = false;
        setFormBusy(submitBtn, false);
        return;
      }
      showSuccess(res.user.name, res.user.role);
    } catch (err) {
      showFormError(errorEl, err.error || 'Could not create account.');
      setFormBusy(submitBtn, false);
    }
  });
}

/* ----------------------------------------------------------------
   FORGOT PASSWORD (Send Supabase reset email)
---------------------------------------------------------------- */
const forgotForm = qs('#forgotForm');
if (forgotForm) {
  const fEmail = qs('#forgotEmail');
  const fEmailErr = qs('#forgotEmailErr');
  const fErr = qs('#forgotError');
  const fSuccess = qs('#forgotSuccess');
  const fSubmit = qs('#forgotSubmit');

  qs('#forgotPwLink')?.addEventListener('click', (e) => {
    e.preventDefault();
    hideFormError(fErr);
    if (fSuccess) fSuccess.hidden = true;
    clearState(fEmail, fEmailErr);
    const typed = qs('#loginEmail')?.value.trim();
    if (fEmail && typed && !fEmail.value) fEmail.value = typed;
    showPanel('forgot');
  });

  fEmail?.addEventListener('input', () => clearState(fEmail, fEmailErr));

  forgotForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideFormError(fErr);
    if (fSuccess) fSuccess.hidden = true;

    const email = fEmail?.value.trim() || '';
    if (!email || !isValidEmail(email)) {
      setError(fEmail, fEmailErr, !email ? 'Please enter your email address.' : 'Please enter a valid email address.');
      fEmail?.focus();
      return;
    }

    setFormBusy(fSubmit, true);
    try {
      const res = await requestPasswordReset(email);
      if (fSuccess) {
        fSuccess.textContent = `Password reset instructions sent to ${res.email}. Check your inbox and open the link to set a new password.`;
        fSuccess.hidden = false;
      }
    } catch (err) {
      showFormError(fErr, err.error || 'Could not send reset email.');
    } finally {
      setFormBusy(fSubmit, false);
    }
  });
}

/* ----------------------------------------------------------------
   RECOVERY PASSWORD UPDATE (After opening Supabase reset link)
---------------------------------------------------------------- */
const recoveryForm = qs('#recoveryForm');
if (recoveryForm) {
  const rPw = qs('#recoveryNewPw');
  const rConf = qs('#recoveryConfirmPw');
  const rPwErr = qs('#recoveryNewPwErr');
  const rConfErr = qs('#recoveryConfirmPwErr');
  const rErr = qs('#recoveryError');
  const rSuc = qs('#recoverySuccess');
  const rSubmit = qs('#recoverySubmit');

  [ [rPw, rPwErr], [rConf, rConfErr] ].forEach(([inp, errEl]) => {
    inp?.addEventListener('input', () => clearState(inp, errEl));
  });

  recoveryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideFormError(rErr);
    if (rSuc) rSuc.hidden = true;

    const pw = rPw?.value || '';
    const cf = rConf?.value || '';
    let valid = true;
    if (!pw || !allPwReqsMet(pw)) {
      setError(rPw, rPwErr, 'Password needs 8+ chars, 1 uppercase, 1 number & 1 special symbol.');
      valid = false;
    }
    if (!cf || cf !== pw) {
      setError(rConf, rConfErr, !cf ? 'Please confirm your new password.' : 'Passwords do not match.');
      valid = false;
    }
    if (!valid) return;

    setFormBusy(rSubmit, true);
    try {
      await updateRecoveredPassword(pw);
      if (rSuc) {
        rSuc.textContent = 'Password updated successfully! Redirecting to your dashboard…';
        rSuc.hidden = false;
      }
      const user = await refreshSupabaseAuthUser();
      setTimeout(() => {
        window.location.href = getSafeNextUrl(user?.role);
      }, 1200);
    } catch (err) {
      showFormError(rErr, err.error || 'Your reset link may have expired. Request a new reset email.');
    } finally {
      setFormBusy(rSubmit, false);
    }
  });
}
