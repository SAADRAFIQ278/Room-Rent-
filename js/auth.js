/**
 * RoomRent — Real Supabase Authentication & Route Authorization
 *
 * Exports:
 *   initAuth()                      — updates navbar/drawer with live Supabase session
 *   getUser()                       — returns cached { id, name, email, role } or null
 *   getHomeRouteForRole(role)       — returns authorized dashboard path for role
 *   refreshSupabaseAuthUser()       — verifies session + profile with Supabase & syncs state
 *   requireRouteAuth(allowedRoles)  — protects Student, Host, Profile & Admin routes
 *   loginWithEmail(email, password) — signs in via Supabase Auth
 *   signupWithEmail(name, email, password, role) — registers Student or Host via Supabase Auth
 *   resendSignupConfirmation(email) — resends signup confirmation email
 *   requestPasswordReset(email)     — sends Supabase password recovery email
 *   updateRecoveredPassword(pw)     — updates password during recovery session
 *   logout()                        — signs out via Supabase Auth & redirects to auth.html
 */

import { getSupabaseClient, isSupabaseConfigured, loadSupabaseEnv } from './supabase-client.js';

'use strict';

const AUTH_USER_KEY = 'rr_auth_user_v1';
const LEGACY_DEMO_KEY = 'rr_demo_session_v1';
const LEGACY_ACCOUNTS_KEY = 'rr_demo_accounts_v1';
const PROFILE_KEY = 'rr_profile_v1';
const MODE_KEY = 'rr_mode_v1';

let authListenerBound = false;

function readCachedUser() {
  try {
    // Clear any legacy demo session/accounts artifacts
    localStorage.removeItem(LEGACY_DEMO_KEY);
    localStorage.removeItem(LEGACY_ACCOUNTS_KEY);
    return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || 'null');
  } catch {
    return null;
  }
}

function writeCachedUser(user) {
  try {
    localStorage.removeItem(LEGACY_DEMO_KEY);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ ...user, ts: Date.now() }));
  } catch { /* ignore */ }
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clearCachedSession() {
  try {
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem(LEGACY_DEMO_KEY);
    localStorage.removeItem(LEGACY_ACCOUNTS_KEY);
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem('rr_saved_ids_v1');
    localStorage.removeItem('rr_recent_v1');
  } catch { /* ignore */ }
}

export function getHomeRouteForRole(role) {
  if (role === 'admin') return 'admin.html';
  if (role === 'host') return 'seller.html';
  return 'dashboard.html';
}

export function getUser() {
  const s = readCachedUser();
  if (!s || !s.id || s.provider !== 'supabase') return null;
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    role: s.role || 'student',
    verificationStatus: s.verificationStatus || 'unverified',
    accountStatus: s.accountStatus || 'active',
    provider: 'supabase'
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
  writeCachedUser(sessionObj);

  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({
      name: fullName,
      email: authUser.email,
      phone: profileRow?.phone || '',
      university: profileRow?.university || '',
      city: profileRow?.city || '',
      role
    }));
    localStorage.setItem(MODE_KEY, JSON.stringify(role === 'host' ? 'seller' : 'buyer'));
  } catch { /* ignore */ }

  return sessionObj;
}

async function fetchProfileForUser(supabase, userId) {
  const { data: profileRow, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) return null;
  return profileRow;
}

export async function refreshSupabaseAuthUser() {
  await loadSupabaseEnv();
  if (!isSupabaseConfigured()) {
    clearCachedSession();
    return null;
  }

  const supabase = await getSupabaseClient();
  if (!supabase) return getUser();

  if (!authListenerBound) {
    authListenerBound = true;
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        clearCachedSession();
      } else if (event === 'PASSWORD_RECOVERY') {
        window.dispatchEvent(new CustomEvent('rr:passwordrecovery'));
      }
    });
  }

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session?.user) {
    clearCachedSession();
    return null;
  }

  // Server-verify JWT with Supabase Auth API
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData?.user) {
    await supabase.auth.signOut().catch(() => {});
    clearCachedSession();
    return null;
  }

  const profileRow = await fetchProfileForUser(supabase, userData.user.id);
  if (profileRow?.account_status === 'suspended') {
    await supabase.auth.signOut().catch(() => {});
    clearCachedSession();
    return null;
  }

  return syncProfileCacheFromSupabase(userData.user, profileRow);
}

/**
 * Route protection guard for Student, Host, Profile, and Admin routes.
 */
export async function requireRouteAuth(allowedRoles = ['student', 'host', 'admin']) {
  const user = await refreshSupabaseAuthUser();
  if (!user) {
    const file = window.location.pathname.split('/').pop() || 'dashboard.html';
    window.location.replace(`auth.html?next=${encodeURIComponent(file)}`);
    return null;
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
    window.location.replace(getHomeRouteForRole(user.role));
    return null;
  }

  return user;
}

export async function loginWithEmail(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  await loadSupabaseEnv();

  if (!isSupabaseConfigured()) {
    throw { error: 'Supabase authentication is not configured. Check your environment setup.' };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    throw { error: 'Unable to connect to Supabase authentication service.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password
  });

  if (error) {
    const msg = error.message || 'Invalid email or password.';
    if (/email not confirmed/i.test(msg)) {
      throw { error: 'Please confirm your email address using the link sent to your inbox before signing in.', needsConfirmation: true, email: normalizedEmail };
    }
    throw { error: msg };
  }

  const profileRow = await fetchProfileForUser(supabase, data.user.id);
  if (profileRow?.account_status === 'suspended') {
    await supabase.auth.signOut().catch(() => {});
    clearCachedSession();
    throw { error: 'Your account has been suspended by an administrator.' };
  }

  const user = syncProfileCacheFromSupabase(data.user, profileRow);
  return { user };
}

export async function signupWithEmail(name, email, password, role = 'student') {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  // Security: public registration allows only student or host
  const safeRole = role === 'host' ? 'host' : 'student';
  await loadSupabaseEnv();

  if (!isSupabaseConfigured()) {
    throw { error: 'Supabase authentication is not configured.' };
  }

  const supabase = await getSupabaseClient();
  if (!supabase) {
    throw { error: 'Unable to initialize Supabase authentication.' };
  }

  const emailRedirectTo = window.location.origin && window.location.origin !== 'null'
    ? `${window.location.origin}/auth.html`
    : undefined;

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: {
        full_name: name.trim(),
        role: safeRole
      },
      ...(emailRedirectTo ? { emailRedirectTo } : {})
    }
  });

  if (error) {
    const msg = error.message || 'Could not create account.';
    if (/rate limit/i.test(msg)) {
      throw { error: 'Email rate limit reached on Supabase default mailer. Wait a few minutes or disable Confirm email in Supabase Auth settings.' };
    }
    throw { error: msg };
  }

  // Supabase returns empty identities array when email is already registered & confirmation enabled
  if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw { error: 'An account with this email is already registered. Please sign in or reset your password.' };
  }

  if (data?.session && data?.user) {
    const profileRow = await fetchProfileForUser(supabase, data.user.id);
    const user = syncProfileCacheFromSupabase(data.user, profileRow);
    return { user, requiresEmailConfirmation: false };
  }

  return {
    user: { name: name.trim(), email: normalizedEmail, role: safeRole, provider: 'supabase' },
    requiresEmailConfirmation: true
  };
}

export async function resendSignupConfirmation(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  await loadSupabaseEnv();
  const supabase = await getSupabaseClient();
  if (!supabase) throw { error: 'Unable to reach Supabase authentication.' };

  const emailRedirectTo = window.location.origin && window.location.origin !== 'null'
    ? `${window.location.origin}/auth.html`
    : undefined;

  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: normalizedEmail,
    options: emailRedirectTo ? { emailRedirectTo } : undefined
  });

  if (error) throw { error: error.message || 'Could not resend confirmation email.' };
  return { ok: true };
}

export async function requestPasswordReset(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  await loadSupabaseEnv();
  const supabase = await getSupabaseClient();
  if (!supabase) throw { error: 'Unable to reach Supabase authentication.' };

  const redirectTo = window.location.origin && window.location.origin !== 'null'
    ? `${window.location.origin}/auth.html#recovery`
    : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(
    normalizedEmail,
    redirectTo ? { redirectTo } : undefined
  );

  if (error) throw { error: error.message || 'Could not send reset email.' };
  return { email: normalizedEmail };
}

export async function updateRecoveredPassword(newPassword) {
  await loadSupabaseEnv();
  const supabase = await getSupabaseClient();
  if (!supabase) throw { error: 'Unable to reach Supabase authentication.' };

  const { data, error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw { error: error.message || 'Could not update password.' };

  if (data?.user) {
    const profileRow = await fetchProfileForUser(supabase, data.user.id);
    syncProfileCacheFromSupabase(data.user, profileRow);
  }
  return { ok: true };
}

export async function logout() {
  try {
    await loadSupabaseEnv();
    if (isSupabaseConfigured()) {
      const supabase = await getSupabaseClient();
      if (supabase) await supabase.auth.signOut();
    }
  } catch { /* ignore */ }
  clearCachedSession();
  window.location.href = 'auth.html';
}

/* ----------------------------------------------------------------
   Navbar DOM helpers
---------------------------------------------------------------- */
function qs(sel, root = document) { return root.querySelector(sel); }

function renderLoggedOut(actionsEl) {
  actionsEl.innerHTML = `
    <a href="auth.html" class="btn-rr btn-rr-ghost btn-rr-sm" id="navLoginBtn">Sign In</a>
    <a href="auth.html#signup" class="btn-rr btn-rr-primary btn-rr-sm" id="navSignupBtn">Get Started</a>
  `;
}

function renderLoggedIn(actionsEl, user) {
  const initials = (user.name || 'U')
    .split(' ')
    .map(w => w[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const dashHref = getHomeRouteForRole(user.role);
  const dashLabel = user.role === 'admin' ? 'Admin Console' : (user.role === 'host' ? 'Host Dashboard' : 'Student Dashboard');

  const safeName = escHtml(user.name || 'User');
  const safeFirst = escHtml((user.name || 'User').split(' ')[0]);
  const safeEmail = escHtml(user.email || '');
  const safeInitials = escHtml(initials);

  actionsEl.innerHTML = `
    <div class="nav-user-menu" id="navUserMenu">
      <button
        type="button"
        class="nav-user-btn"
        id="navUserBtn"
        aria-label="User menu for ${safeName}"
        aria-expanded="false"
        aria-haspopup="true"
      >
        <span class="nav-user-avatar" aria-hidden="true">${safeInitials}</span>
        <span class="nav-user-name">${safeFirst}</span>
        <i class="bi bi-chevron-down nav-user-chevron" aria-hidden="true"></i>
      </button>
      <div class="nav-user-dropdown" id="navUserDropdown" role="menu" hidden>
        <div class="nav-user-dropdown__header">
          <p class="nav-user-dropdown__name">${safeName}</p>
          <p class="nav-user-dropdown__email">${safeEmail}</p>
        </div>
        <ul class="nav-user-dropdown__list" role="list">
          <li role="menuitem">
            <a href="${dashHref}" class="nav-user-dropdown__item">
              <i class="bi bi-grid-1x2" aria-hidden="true"></i> ${dashLabel}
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
          <button type="button" class="nav-user-dropdown__logout" id="navLogoutBtn">
            <i class="bi bi-box-arrow-right" aria-hidden="true"></i> Sign out
          </button>
        </div>
      </div>
    </div>
  `;

  const btn = qs('#navUserBtn');
  const dropdown = qs('#navUserDropdown');

  function openMenu() {
    dropdown.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    qs('.nav-user-dropdown__item', dropdown)?.focus();
  }

  function closeMenu() {
    dropdown.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  }

  btn.addEventListener('click', () => {
    dropdown.hidden ? openMenu() : closeMenu();
  });

  document.addEventListener('click', (e) => {
    if (!actionsEl.contains(e.target)) closeMenu();
  }, { capture: true });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });

  qs('#navLogoutBtn')?.addEventListener('click', logout);
}

function updateDrawerAuth(user) {
  const drawerAuth = qs('.rr-drawer__auth');
  if (!drawerAuth) return;

  if (user) {
    const dashHref = getHomeRouteForRole(user.role);
    const safeName = escHtml(user.name || 'User');
    const safeEmail = escHtml(user.email || '');
    const safeInitials = escHtml((user.name || 'U').split(' ').map(w => w[0] || '').join('').slice(0, 2).toUpperCase());
    drawerAuth.innerHTML = `
      <div class="drawer-user-info">
        <span class="drawer-user-avatar">${safeInitials}</span>
        <div>
          <p class="drawer-user-name">${safeName}</p>
          <p class="drawer-user-email">${safeEmail}</p>
        </div>
      </div>
      <a href="${dashHref}" class="btn-rr btn-rr-primary w-100 mb-2">Go to Dashboard</a>
      <button type="button" class="btn-rr btn-rr-secondary w-100" id="drawerLogoutBtn">
        <i class="bi bi-box-arrow-right" aria-hidden="true"></i> Sign out
      </button>
    `;
    qs('#drawerLogoutBtn')?.addEventListener('click', logout);
  } else {
    drawerAuth.innerHTML = `
      <a href="auth.html" class="btn-rr btn-rr-secondary w-100 mb-2">Sign In</a>
      <a href="auth.html#signup" class="btn-rr btn-rr-primary w-100">Create Account</a>
    `;
  }
}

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
