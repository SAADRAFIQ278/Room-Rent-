/**
 * RoomRent — Auth Page Controller
 * Phase 8 · Handles auth.html interactions only.
 *
 * Responsibilities:
 *   - Tab switching (Sign In / Create Account)
 *   - URL hash routing (#signup opens signup panel on load)
 *   - Login form validation + submission
 *   - Signup form validation + password requirements
 *   - Show/hide password toggles
 *   - Forgot password placeholder
 *   - Success animation + redirect
 *   - Redirect already-logged-in users
 */

import { getUser, demoLogin, demoSignup, demoResetPassword, refreshSupabaseAuthUser } from './auth.js';
import { isSupabaseConfigured, loadSupabaseEnv } from './supabase-client.js';
import { initPublicTheme } from './theme.js';

'use strict';

window.__RR_AUTH_READY = true;

const qs  = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

function getDashboardUrl(role) {
  if (role === 'admin') return 'admin.html';
  if (role === 'host') return 'seller.html';
  try {
    const mode = JSON.parse(localStorage.getItem('rr_mode_v1') || '"buyer"');
    return mode === 'seller' ? 'seller.html' : 'dashboard.html';
  } catch {
    return 'dashboard.html';
  }
}

/* ----------------------------------------------------------------
   Redirect if already logged in (also validate Supabase session)
---------------------------------------------------------------- */
(async () => {
  await loadSupabaseEnv();
  const noticeEl = qs('#authModeNotice');
  if (noticeEl && isSupabaseConfigured()) {
    noticeEl.innerHTML = `
      <i class="bi bi-shield-check" aria-hidden="true"></i>
      <div>
        <strong>Connected to Supabase Auth.</strong>
        Sign in or create a Student / Property Owner account backed by Supabase, or test local demo login with <strong>demo@roomrent.pk</strong>.
      </div>
    `;
  }

  const synced = await refreshSupabaseAuthUser().catch(() => getUser());
  if (synced) {
    window.location.replace(getDashboardUrl(synced.role));
  }
})();

// GSAP Card entrance + Public Theme Toggle
document.addEventListener('DOMContentLoaded', () => {
  initPublicTheme();
  if (typeof window !== 'undefined' && window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.gsap.fromTo('#authCard',
      { opacity: 0, y: 24, scale: 0.98 },
      { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'power3.out' }
    );
  }
});

/* ----------------------------------------------------------------
   Tab switcher
---------------------------------------------------------------- */
const TAB_LOGIN     = qs('#tabLogin');
const TAB_SIGNUP    = qs('#tabSignup');
const PANEL_LOGIN   = qs('#panelLogin');
const PANEL_SIGNUP  = qs('#panelSignup');
const PANEL_FORGOT  = qs('#panelForgot');
const PANEL_SUCCESS = qs('#panelSuccess');

function showPanel(which) {
  const isLogin  = which === 'login';
  const isSignup = which === 'signup';
  const isForgot = which === 'forgot';

  TAB_LOGIN.classList.toggle('is-active', isLogin);
  TAB_SIGNUP.classList.toggle('is-active', isSignup);
  TAB_LOGIN.setAttribute('aria-selected',  String(isLogin));
  TAB_SIGNUP.setAttribute('aria-selected', String(isSignup));

  PANEL_LOGIN.hidden   = !isLogin;
  PANEL_SIGNUP.hidden  = !isSignup;
  if (PANEL_FORGOT) PANEL_FORGOT.hidden = !isForgot;
  PANEL_SUCCESS.hidden = true;

  const activePanel = isSignup ? PANEL_SIGNUP : (isForgot && PANEL_FORGOT ? PANEL_FORGOT : PANEL_LOGIN);
  const firstInput = qs('input', activePanel);
  setTimeout(() => firstInput?.focus(), 60);
}

TAB_LOGIN.addEventListener('click',  () => showPanel('login'));
TAB_SIGNUP.addEventListener('click', () => showPanel('signup'));

// "Switch to" links inside panels
qsa('[data-switch-to]').forEach(btn => {
  btn.addEventListener('click', () => showPanel(btn.dataset.switchTo));
});

// Hash routing
function handleHash() {
  if (window.location.hash === '#signup') showPanel('signup');
  else                                     showPanel('login');
}
window.addEventListener('hashchange', handleHash);
handleHash();

/* ----------------------------------------------------------------
   Show/hide password toggles
---------------------------------------------------------------- */
qsa('.auth-pw-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    const targetId = btn.dataset.target;
    const input    = qs(`#${targetId}`);
    if (!input) return;

    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';

    const icon = btn.querySelector('i');
    if (icon) {
      icon.className = isPassword ? 'bi bi-eye-slash' : 'bi bi-eye';
    }
    btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
  });
});

/* ----------------------------------------------------------------
   Password requirements checker
---------------------------------------------------------------- */
const PW_RULES = {
  length:  pw => pw.length >= 8,
  upper:   pw => /[A-Z]/.test(pw),
  number:  pw => /\d/.test(pw),
  special: pw => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pw),
};

function updatePwReqs(value) {
  qsa('.pw-req').forEach(item => {
    const key  = item.dataset.req;
    const met  = PW_RULES[key]?.(value) ?? false;
    const icon = qs('.pw-req__icon', item);

    item.classList.toggle('is-met', met);
    if (icon) {
      icon.className = met ? 'bi bi-check-circle-fill pw-req__icon' : 'bi bi-circle pw-req__icon';
    }
  });
}

function allPwReqsMet(value) {
  return Object.values(PW_RULES).every(fn => fn(value));
}

const signupPwInput = qs('#signupPassword');
if (signupPwInput) {
  signupPwInput.addEventListener('input', () => updatePwReqs(signupPwInput.value));
}

/* ----------------------------------------------------------------
   Validation helpers
---------------------------------------------------------------- */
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
  submitBtn.disabled = busy;
  const text    = qs('.auth-submit__text', submitBtn);
  const spinner = qs('.auth-submit__spinner', submitBtn);
  if (text)    text.style.opacity  = busy ? '0' : '1';
  if (spinner) spinner.hidden       = !busy;
}

function showFormError(errorEl, message) {
  errorEl.textContent = message;
  errorEl.hidden      = false;
  errorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideFormError(errorEl) {
  errorEl.hidden = true;
}

/* ----------------------------------------------------------------
   Success screen
---------------------------------------------------------------- */
function showSuccess(name, role) {
  const targetUrl = getDashboardUrl(role);

  PANEL_LOGIN.hidden   = true;
  PANEL_SIGNUP.hidden  = true;
  if (PANEL_FORGOT) PANEL_FORGOT.hidden = true;
  PANEL_SUCCESS.hidden = false;

  const title   = qs('#successTitle');
  const sub     = qs('#successSub');
  const bar     = qs('#successBar');
  const backBtn = qs('#successBackBtn');

  if (title)   title.textContent = `Welcome${name ? ', ' + name.split(' ')[0] : ''}!`;
  if (sub)     sub.textContent   = 'Redirecting to your RoomRent dashboard in a moment…';
  if (backBtn) backBtn.setAttribute('href', targetUrl);

  // Animate progress bar then redirect
  requestAnimationFrame(() => {
    if (bar) bar.style.width = '100%';
  });

  setTimeout(() => {
    window.location.href = targetUrl;
  }, 1600);
}

/* ----------------------------------------------------------------
   LOGIN FORM
---------------------------------------------------------------- */
const loginForm = qs('#loginForm');

if (loginForm) {
  // Real-time validation on blur
  const emailInput = qs('#loginEmail');
  const pwInput    = qs('#loginPassword');
  const emailErr   = qs('#loginEmailErr');
  const pwErr      = qs('#loginPwErr');

  emailInput?.addEventListener('input', () => clearState(emailInput, emailErr));
  pwInput?.addEventListener('input', () => clearState(pwInput, pwErr));

  emailInput?.addEventListener('blur', () => {
    const val = emailInput.value.trim();
    if (!val)              setError(emailInput, emailErr, 'Please enter your email address.');
    else if (!isValidEmail(val)) setError(emailInput, emailErr, 'Please enter a valid email address.');
    else                   setValid(emailInput, emailErr);
  });

  pwInput?.addEventListener('blur', () => {
    if (!pwInput.value) setError(pwInput, pwErr, 'Please enter your password.');
    else                clearState(pwInput, pwErr);
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email     = emailInput.value.trim();
    const password  = pwInput.value;
    const remember  = Boolean(qs('#loginRemember')?.checked);
    const errorEl   = qs('#loginError');
    const submitBtn = qs('#loginSubmit');

    hideFormError(errorEl);

    // Validate
    let valid = true;
    let firstInvalid = null;
    if (!email)            { setError(emailInput, emailErr, 'Please enter your email address.'); valid = false; firstInvalid = firstInvalid || emailInput; }
    else if (!isValidEmail(email)) { setError(emailInput, emailErr, 'Please enter a valid email address.'); valid = false; firstInvalid = firstInvalid || emailInput; }
    if (!password)         { setError(pwInput, pwErr, 'Please enter your password.'); valid = false; firstInvalid = firstInvalid || pwInput; }

    if (!valid) {
      firstInvalid?.focus();
      return;
    }

    setFormBusy(submitBtn, true);

    try {
      const { user } = await demoLogin(email, password, remember);
      showSuccess(user.name, user.role);
    } catch (err) {
      showFormError(errorEl, err.error || 'Something went wrong. Please try again.');
      setFormBusy(submitBtn, false);
    }
  });
}

/* ----------------------------------------------------------------
   SIGNUP FORM
---------------------------------------------------------------- */
const signupForm = qs('#signupForm');

if (signupForm) {
  const nameInput    = qs('#signupName');
  const emailInput   = qs('#signupEmail');
  const pwInput      = qs('#signupPassword');
  const confirmInput = qs('#signupConfirm');
  const nameErr      = qs('#signupNameErr');
  const emailErr     = qs('#signupEmailErr');
  const pwErr        = qs('#signupPwErr');
  const confirmErr   = qs('#signupConfirmErr');

  nameInput?.addEventListener('input', () => clearState(nameInput, nameErr));
  emailInput?.addEventListener('input', () => clearState(emailInput, emailErr));
  pwInput?.addEventListener('input', () => clearState(pwInput, pwErr));
  confirmInput?.addEventListener('input', () => clearState(confirmInput, confirmErr));

  // Real-time blur validation
  nameInput?.addEventListener('blur', () => {
    const val = nameInput.value.trim();
    if (!val || val.length < 2) setError(nameInput, nameErr, 'Please enter your full name (at least 2 characters).');
    else                        setValid(nameInput, nameErr);
  });

  emailInput?.addEventListener('blur', () => {
    const val = emailInput.value.trim();
    if (!val)              setError(emailInput, emailErr, 'Please enter your email address.');
    else if (!isValidEmail(val)) setError(emailInput, emailErr, 'Please enter a valid email address.');
    else                   setValid(emailInput, emailErr);
  });

  pwInput?.addEventListener('blur', () => {
    const val = pwInput.value;
    if (!val)                   setError(pwInput, pwErr, 'Please create a password.');
    else if (!allPwReqsMet(val))  setError(pwInput, pwErr, 'Password does not meet all requirements.');
    else                        setValid(pwInput, pwErr);
  });

  confirmInput?.addEventListener('blur', () => {
    if (!confirmInput.value)                  setError(confirmInput, confirmErr, 'Please confirm your password.');
    else if (confirmInput.value !== pwInput?.value) setError(confirmInput, confirmErr, 'Passwords do not match.');
    else                                      setValid(confirmInput, confirmErr);
  });

  // Re-check confirm when password changes
  pwInput?.addEventListener('input', () => {
    if (confirmInput.value && confirmInput.value !== pwInput.value) {
      setError(confirmInput, confirmErr, 'Passwords do not match.');
    } else if (confirmInput.value) {
      setValid(confirmInput, confirmErr);
    }
  });

  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name     = nameInput.value.trim();
    const email    = emailInput.value.trim();
    const password = pwInput.value;
    const confirm  = confirmInput.value;
    const role     = qs('#signupRole')?.value || 'student';
    const errorEl  = qs('#signupError');
    const successEl = qs('#signupSuccess');
    const submitBtn = qs('#signupSubmit');

    hideFormError(errorEl);
    if (successEl) successEl.hidden = true;

    let valid = true;
    let firstInvalid = null;
    if (!name || name.length < 2)     { setError(nameInput, nameErr, 'Please enter your full name (at least 2 characters).'); valid = false; firstInvalid = firstInvalid || nameInput; }
    if (!email)                       { setError(emailInput, emailErr, 'Please enter your email address.'); valid = false; firstInvalid = firstInvalid || emailInput; }
    else if (!isValidEmail(email))    { setError(emailInput, emailErr, 'Please enter a valid email address.'); valid = false; firstInvalid = firstInvalid || emailInput; }
    if (!password)                    { setError(pwInput, pwErr, 'Please create a password.'); valid = false; firstInvalid = firstInvalid || pwInput; }
    else if (!allPwReqsMet(password)) { setError(pwInput, pwErr, 'Password does not meet all requirements.'); valid = false; firstInvalid = firstInvalid || pwInput; }
    if (!confirm)                     { setError(confirmInput, confirmErr, 'Please confirm your password.'); valid = false; firstInvalid = firstInvalid || confirmInput; }
    else if (password !== confirm)    { setError(confirmInput, confirmErr, 'Passwords do not match.'); valid = false; firstInvalid = firstInvalid || confirmInput; }

    if (!valid) {
      firstInvalid?.focus();
      return;
    }

    setFormBusy(submitBtn, true);

    try {
      const res = await demoSignup(name, email, password, role);
      if (res.requiresEmailConfirmation) {
        if (successEl) {
          successEl.textContent = `Account created for ${res.user.email}! Please check your email inbox to confirm your address before signing in.`;
          successEl.hidden = false;
        }
        setFormBusy(submitBtn, false);
        return;
      }
      showSuccess(res.user.name, res.user.role);
    } catch (err) {
      showFormError(errorEl, err.error || 'Something went wrong. Please try again.');
      setFormBusy(submitBtn, false);
    }
  });
}

/* ----------------------------------------------------------------
   Forgot password — functional frontend-only demo reset flow
---------------------------------------------------------------- */
const forgotForm      = qs('#forgotForm');
const forgotEmail     = qs('#forgotEmail');
const forgotNewPw     = qs('#forgotNewPw');
const forgotConfirmPw = qs('#forgotConfirmPw');
const forgotEmailErr  = qs('#forgotEmailErr');
const forgotNewPwErr  = qs('#forgotNewPwErr');
const forgotConfirmErr = qs('#forgotConfirmPwErr');
const forgotErrorEl   = qs('#forgotError');
const forgotSuccessEl = qs('#forgotSuccess');
const forgotSubmitBtn = qs('#forgotSubmit');

qs('#forgotPwLink')?.addEventListener('click', (e) => {
  e.preventDefault();
  if (forgotErrorEl) forgotErrorEl.hidden = true;
  if (forgotSuccessEl) forgotSuccessEl.hidden = true;
  clearState(forgotEmail, forgotEmailErr);
  clearState(forgotNewPw, forgotNewPwErr);
  clearState(forgotConfirmPw, forgotConfirmErr);

  const typedLoginEmail = qs('#loginEmail')?.value.trim();
  if (forgotEmail && typedLoginEmail && !forgotEmail.value) {
    forgotEmail.value = typedLoginEmail;
  }
  showPanel('forgot');
});

[
  [forgotEmail, forgotEmailErr],
  [forgotNewPw, forgotNewPwErr],
  [forgotConfirmPw, forgotConfirmErr]
].forEach(([inp, err]) => {
  inp?.addEventListener('input', () => clearState(inp, err));
});

forgotForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (forgotErrorEl) forgotErrorEl.hidden = true;
  if (forgotSuccessEl) forgotSuccessEl.hidden = true;

  const email   = forgotEmail?.value.trim() || '';
  const newPw   = forgotNewPw?.value || '';
  const confirm = forgotConfirmPw?.value || '';

  let valid = true;
  let firstInvalid = null;

  if (!email) {
    setError(forgotEmail, forgotEmailErr, 'Please enter your account email address.');
    valid = false;
    firstInvalid = firstInvalid || forgotEmail;
  } else if (!isValidEmail(email)) {
    setError(forgotEmail, forgotEmailErr, 'Please enter a valid email address.');
    valid = false;
    firstInvalid = firstInvalid || forgotEmail;
  }

  if (!newPw) {
    setError(forgotNewPw, forgotNewPwErr, 'Please enter a new password.');
    valid = false;
    firstInvalid = firstInvalid || forgotNewPw;
  } else if (!allPwReqsMet(newPw)) {
    setError(forgotNewPw, forgotNewPwErr, 'Password needs 8+ chars, 1 uppercase, 1 number & 1 special symbol.');
    valid = false;
    firstInvalid = firstInvalid || forgotNewPw;
  }

  if (!confirm) {
    setError(forgotConfirmPw, forgotConfirmErr, 'Please confirm your new password.');
    valid = false;
    firstInvalid = firstInvalid || forgotConfirmPw;
  } else if (newPw !== confirm) {
    setError(forgotConfirmPw, forgotConfirmErr, 'Passwords do not match.');
    valid = false;
    firstInvalid = firstInvalid || forgotConfirmPw;
  }

  if (!valid) {
    firstInvalid?.focus();
    return;
  }

  setFormBusy(forgotSubmitBtn, true);

  try {
    const res = await demoResetPassword(email, newPw);
    if (forgotSuccessEl) {
      forgotSuccessEl.textContent = res.viaSupabaseEmail
        ? `Password reset email requested for ${res.email} via Supabase Auth! Check your inbox for the reset link.`
        : `Demo password updated for ${res.email}! You can now sign in with your new password.`;
      forgotSuccessEl.hidden = false;
    }
    const loginEmailInput = qs('#loginEmail');
    if (loginEmailInput) loginEmailInput.value = res.email;
    if (forgotNewPw) forgotNewPw.value = '';
    if (forgotConfirmPw) forgotConfirmPw.value = '';
  } catch (err) {
    showFormError(forgotErrorEl, err.error || 'Could not update demo password.');
  } finally {
    setFormBusy(forgotSubmitBtn, false);
  }
});
