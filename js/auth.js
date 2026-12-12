/**
 * RoomRent — Demo Authentication
 * Phase 8 · Frontend-only · NOT secure real authentication.
 *
 * ⚠️  DEMO ONLY  ⚠️
 * This module simulates an authentication flow using localStorage
 * so the UI can demonstrate logged-in/logged-out states.
 * It does NOT provide any real security.
 * Passwords are not stored.  A session flag is stored only.
 * Replace this entire module with Supabase Auth in a later phase.
 *
 * Exports:
 *   initAuth()          — call once; updates navbar, wires logout
 *   getUser()           — returns { name, email } or null
 *   demoLogin(email, password, remember) — resolves/rejects with { user } or { error }
 *   demoSignup(name, email, password)    — resolves/rejects with { user } or { error }
 *   logout()            — clears session, reloads page
 */

import { getSupabaseClient, isSupabaseConfigured, loadSupabaseEnv } from './supabase-client.js';

'use strict';

const SESSION_KEY  = 'rr_demo_session_v1';
const ACCOUNTS_KEY = 'rr_demo_accounts_v1';
const PROFILE_KEY  = 'rr_profile_v1';
const MODE_KEY     = 'rr_mode_v1';

/* ----------------------------------------------------------------
   Tiny deterministic hash — NOT cryptographic.
   Just a demo stand-in so we don't store the password string.
   Real implementation uses Supabase Auth (bcrypt server-side).
---------------------------------------------------------------- */
function demoHash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = (h * 33) ^ str.charCodeAt(i);
  }
  return (h >>> 0).toString(36);
}

/* ----------------------------------------------------------------
   Storage helpers
---------------------------------------------------------------- */
function readAccounts() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]');
  } catch { return []; }
}

function writeAccounts(accounts) {
  try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts)); } catch { /* ignore */ }
}

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch { return null; }
}

function writeSession(user) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...user, ts: Date.now() }));
  } catch { /* ignore */ }
}

function clearSession() {
  try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
}

/* ----------------------------------------------------------------
   Public API
---------------------------------------------------------------- */

/**
 * Returns the currently logged-in user's { name, email } or null.
 */
export function getUser() {
  const s = readSession();
  if (!s) return null;
  return {
    id: s.id || null,
    name: s.name,
    email: s.email,
    role: s.role || 'student',
    provider: s.provider || 'demo'
  };
}

function syncProfileCacheFromSupabase(authUser, profileRow) {
  const fullName =
    profileRow?.full_name ||
    authUser?.user_metadata?.full_name ||
    authUser?.email?.split('@')[0] ||
    'RoomRent User';
  const role = profileRow?.role || (authUser?.user_metadata?.role === 'host' ? 'host' : 'student');
  const sessionObj = {
    id: authUser.id,
    name: fullName,
    email: authUser.email,
    role,
    verificationStatus: profileRow?.verification_status || 'unverified',
    accountStatus: profileRow?.account_status || 'active',
    provider: 'supabase'
  };
  writeSession(sessionObj);

  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({
      name: fullName,
      email: authUser.email,
      phone: profileRow?.phone || '',
      university: profileRow?.university || '',
      city: profileRow?.city || ''
    }));
    localStorage.setItem(MODE_KEY, JSON.stringify(role === 'host' ? 'seller' : 'buyer'));
  } catch { /* ignore */ }

  return sessionObj;
}

export async function refreshSupabaseAuthUser() {
  await loadSupabaseEnv();
  if (!isSupabaseConfigured()) return getUser();
  const supabase = await getSupabaseClient();
  if (!supabase) return getUser();

  const { data } = await supabase.auth.getSession();
  const session = data?.session;
  if (!session?.user) {
    const existing = readSession();
    if (existing?.provider === 'supabase') clearSession();
    return getUser();
  }

  const { data: profileRow } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .maybeSingle();

  if (profileRow?.account_status === 'suspended') {
    await supabase.auth.signOut();
    clearSession();
    return null;
  }

  return syncProfileCacheFromSupabase(session.user, profileRow);
}

/**
 * Demo login: validates credentials against localStorage accounts.
 * If no accounts exist yet, seeds one demo account.
 *
 * @returns Promise<{ user }> on success, Promise<{ error: string }> on failure
 */
function ensureDemoAccount() {
  const accounts = readAccounts();
  const demoEmail = 'demo@roomrent.pk';
  if (!accounts.some(a => a.email.toLowerCase() === demoEmail)) {
    accounts.unshift({
      name:   'Demo Student',
      email:  demoEmail,
      pwHash: demoHash('Demo1234!'),
    });
    writeAccounts(accounts);
  }
  return accounts;
}

export async function demoLogin(email, password, remember = false) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  await loadSupabaseEnv();

  // Keep demo login working cleanly for explicit demo credentials or unconfigured mode
  if (!isSupabaseConfigured() || normalizedEmail === 'demo@roomrent.pk') {
    const accounts = ensureDemoAccount();
    const match = accounts.find(
      a => a.email.toLowerCase() === normalizedEmail
       && a.pwHash === demoHash(password)
    );
    if (!match) {
      throw { error: 'Email or password is incorrect. Try demo@roomrent.pk / Demo1234!' };
    }
    const user = { name: match.name, email: match.email, role: 'student', remember: Boolean(remember), provider: 'demo' };
    writeSession(user);
    return { user };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    throw { error: 'Unable to reach Supabase authentication service.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password
  });

  if (error) {
    const msg = error.message || 'Invalid email or password.';
    if (/email not confirmed/i.test(msg)) {
      throw { error: 'Please confirm your email address using the verification link sent to your inbox.' };
    }
    throw { error: msg };
  }

  const { data: profileRow } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .maybeSingle();

  if (profileRow?.account_status === 'suspended') {
    await supabase.auth.signOut();
    clearSession();
    throw { error: 'This account has been suspended by an administrator.' };
  }

  const user = syncProfileCacheFromSupabase(data.user, profileRow);
  return { user };
}

export async function demoSignup(name, email, password, role = 'student') {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const safeRole = role === 'host' ? 'host' : 'student';
  await loadSupabaseEnv();

  if (!isSupabaseConfigured()) {
    const accounts = ensureDemoAccount();
    if (accounts.some(a => a.email.toLowerCase() === normalizedEmail)) {
      throw { error: 'An account with this email already exists.' };
    }
    const newAccount = { name: name.trim(), email: normalizedEmail, pwHash: demoHash(password), role: safeRole };
    accounts.push(newAccount);
    writeAccounts(accounts);
    const user = { name: newAccount.name, email: newAccount.email, role: safeRole, provider: 'demo' };
    writeSession(user);
    return { user };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    throw { error: 'Unable to initialize Supabase authentication.' };
  }

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: {
        full_name: name.trim(),
        role: safeRole
      }
    }
  });

  if (error) {
    throw { error: error.message || 'Could not create account.' };
  }

  if (data?.session && data?.user) {
    const { data: profileRow } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();
    const user = syncProfileCacheFromSupabase(data.user, profileRow);
    return { user };
  }

  return {
    user: { name: name.trim(), email: normalizedEmail, role: safeRole, provider: 'supabase' },
    requiresEmailConfirmation: true
  };
}

export async function demoResetPassword(email, newPassword) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  await loadSupabaseEnv();

  if (!isSupabaseConfigured() || normalizedEmail === 'demo@roomrent.pk') {
    const accounts = ensureDemoAccount();
    const idx = accounts.findIndex(a => a.email.toLowerCase() === normalizedEmail);
    if (idx === -1) {
      throw { error: 'No demo account found with that email. Try demo@roomrent.pk or create a new account.' };
    }
    accounts[idx] = { ...accounts[idx], pwHash: demoHash(newPassword) };
    writeAccounts(accounts);
    return { email: accounts[idx].email, name: accounts[idx].name };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    throw { error: 'Unable to initialize Supabase password reset.' };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
    redirectTo: `${window.location.origin}/auth.html`
  });

  if (error) {
    throw { error: error.message || 'Could not send reset link.' };
  }

  return { email: normalizedEmail, viaSupabaseEmail: true };
}

export async function logout() {
  try {
    await loadSupabaseEnv();
    if (isSupabaseConfigured()) {
      const supabase = await getSupabaseClient();
      if (supabase) await supabase.auth.signOut();
    }
  } catch { /* ignore */ }
  clearSession();
  window.location.href = 'auth.html';
}

/* ----------------------------------------------------------------
   Navbar DOM helpers
---------------------------------------------------------------- */

function qs(sel, root = document) { return root.querySelector(sel); }

/** Render the logged-out CTAs (Login / Get Started) */
function renderLoggedOut(actionsEl) {
  actionsEl.innerHTML = `
    <a href="auth.html" class="btn-rr btn-rr-ghost btn-rr-sm" id="navLoginBtn">Login</a>
    <a href="auth.html#signup" class="btn-rr btn-rr-primary btn-rr-sm" id="navSignupBtn">Get Started</a>
  `;
}

/** Render the logged-in user menu */
function renderLoggedIn(actionsEl, user) {
  const initials = user.name
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  actionsEl.innerHTML = `
    <div class="nav-user-menu" id="navUserMenu">
      <button
        type="button"
        class="nav-user-btn"
        id="navUserBtn"
        aria-label="User menu for ${user.name}"
        aria-expanded="false"
        aria-haspopup="true"
      >
        <span class="nav-user-avatar" aria-hidden="true">${initials}</span>
        <span class="nav-user-name">${user.name.split(' ')[0]}</span>
        <i class="bi bi-chevron-down nav-user-chevron" aria-hidden="true"></i>
      </button>
      <div class="nav-user-dropdown" id="navUserDropdown" role="menu" hidden>
        <div class="nav-user-dropdown__header">
          <p class="nav-user-dropdown__name">${user.name}</p>
          <p class="nav-user-dropdown__email">${user.email}</p>
        </div>
        <ul class="nav-user-dropdown__list" role="list">
          <li role="menuitem">
            <a href="${user.role === 'admin' ? 'admin.html' : (user.role === 'host' ? 'seller.html' : 'dashboard.html')}" class="nav-user-dropdown__item">
              <i class="bi bi-grid-1x2" aria-hidden="true"></i> ${user.role === 'admin' ? 'Admin Console' : 'Dashboard'}
            </a>
          </li>
          <li role="menuitem">
            <a href="profile.html" class="nav-user-dropdown__item">
              <i class="bi bi-person" aria-hidden="true"></i> My Profile
            </a>
          </li>
          <li role="menuitem">
            <a href="#" class="nav-user-dropdown__item" data-action="show-saved">
              <i class="bi bi-bookmark" aria-hidden="true"></i> Saved Rooms
            </a>
          </li>
        </ul>
        <div class="nav-user-dropdown__footer">
          <p class="nav-user-dropdown__demo-note">
            <i class="bi bi-info-circle" aria-hidden="true"></i>
            ${user.provider === 'supabase' ? 'Signed in via Supabase Auth' : 'Demo session — local storage'}
          </p>
          <button type="button" class="nav-user-dropdown__logout" id="navLogoutBtn">
            <i class="bi bi-box-arrow-right" aria-hidden="true"></i> Sign out
          </button>
        </div>
      </div>
    </div>
  `;

  // Wire dropdown toggle
  const btn      = qs('#navUserBtn');
  const dropdown = qs('#navUserDropdown');

  function openMenu() {
    dropdown.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    // Focus first item
    qs('.nav-user-dropdown__item', dropdown)?.focus();
  }

  function closeMenu() {
    dropdown.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  }

  btn.addEventListener('click', () => {
    dropdown.hidden ? openMenu() : closeMenu();
  });

  // Close on outside click
  document.addEventListener('click', (e) => {
    if (!actionsEl.contains(e.target)) closeMenu();
  }, { capture: true });

  // Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });

  // Logout
  qs('#navLogoutBtn')?.addEventListener('click', logout);
}

/**
 * Update the mobile drawer auth section for logged-in state.
 */
function updateDrawerAuth(user) {
  const drawerAuth = qs('.rr-drawer__auth');
  if (!drawerAuth) return;

  if (user) {
    drawerAuth.innerHTML = `
      <div class="drawer-user-info">
        <span class="drawer-user-avatar">${user.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}</span>
        <div>
          <p class="drawer-user-name">${user.name}</p>
          <p class="drawer-user-email">${user.email}</p>
        </div>
      </div>
      <button type="button" class="btn-rr btn-rr-secondary w-100" id="drawerLogoutBtn">
        <i class="bi bi-box-arrow-right" aria-hidden="true"></i> Sign out
      </button>
    `;
    qs('#drawerLogoutBtn')?.addEventListener('click', logout);
  } else {
    drawerAuth.innerHTML = `
      <a href="auth.html" class="btn-rr btn-rr-secondary w-100 mb-2">Login</a>
      <a href="auth.html#signup" class="btn-rr btn-rr-primary w-100">Get Started</a>
    `;
  }
}

/* ----------------------------------------------------------------
   Public init — call once per page
---------------------------------------------------------------- */
export function initAuth() {
  const actionsEl = qs('.rr-navbar__actions');
  if (!actionsEl) return;

  const renderState = (user) => {
    if (user) renderLoggedIn(actionsEl, user);
    else renderLoggedOut(actionsEl);
    updateDrawerAuth(user);
  };

  renderState(getUser());

  refreshSupabaseAuthUser().then((syncedUser) => {
    renderState(syncedUser);
  }).catch(() => {});
}
