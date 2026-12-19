/**
 * RoomRent — Profile & Mode Store
 * Phase 9 · Frontend-only · localStorage-backed.
 *
 * ⚠️  DEMO ONLY  ⚠️
 * Profile data and mode preferences are stored locally in the
 * browser. Replace with Supabase `profiles` table in a later phase.
 *
 * Exports:
 *   getProfile()                → { name, email, phone, university, city, avatarInitials }
 *   saveProfile(updates)        → saves partial or full profile updates
 *   getMode()                   → 'buyer' | 'seller'
 *   setMode(mode)               → persists mode and dispatches 'rr:modechange' event
 *   getRecentlyViewed()         → array of listing ids (most recent first, max 10)
 *   addRecentlyViewed(id)       → prepends id, deduplicates, trims to 10
 */

'use strict';

import { getUser } from './auth.js';

const PROFILE_KEY = 'rr_profile_v1';
const MODE_KEY    = 'rr_mode_v1';
const RECENT_KEY  = 'rr_recent_v1';

/* ----------------------------------------------------------------
   Helpers
---------------------------------------------------------------- */
function lsRead(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function lsWrite(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* storage quota — degrade silently */ }
}

function makeInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .map(w => w[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?';
}

/* ----------------------------------------------------------------
   Profile
---------------------------------------------------------------- */

/**
 * Returns the current profile, merged with session user data.
 * Fields: name, email, phone, university, city, avatarInitials
 */
export function getProfile() {
  const user    = getUser();   // { name, email } from session
  const stored  = lsRead(PROFILE_KEY, {});
  const sameAccount = !user || !stored.email || stored.email.toLowerCase() === user.email.toLowerCase();

  const name  = (sameAccount && stored.name) ? stored.name : (user?.name || stored.name || '');
  const email = user?.email || stored.email || '';

  return {
    name,
    email,
    phone:          sameAccount ? (stored.phone || '') : '',
    university:     sameAccount ? (stored.university || '') : '',
    city:           sameAccount ? (stored.city || '') : '',
    avatarInitials: makeInitials(name),
  };
}

/**
 * Persists profile updates.
 * @param {Partial<Profile>} updates
 */
export function saveProfile(updates) {
  const current = lsRead(PROFILE_KEY, {});
  const merged  = { ...current, ...updates };
  lsWrite(PROFILE_KEY, merged);

  // Also update the session name if it changed
  if (updates.name) {
    try {
      const AUTH_USER_KEY = 'rr_auth_user_v1';
      const session = JSON.parse(localStorage.getItem(AUTH_USER_KEY) || 'null');
      if (session) {
        session.name = updates.name;
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(session));
      }
    } catch { /* ignore */ }
  }

  return getProfile();
}

/* ----------------------------------------------------------------
   Mode (buyer | seller)
---------------------------------------------------------------- */

export function getMode() {
  const mode = lsRead(MODE_KEY, 'buyer');
  return mode === 'seller' ? 'seller' : 'buyer';
}

export function setMode(mode) {
  const safe = mode === 'seller' ? 'seller' : 'buyer';
  lsWrite(MODE_KEY, safe);
  // Dispatch a custom event so any page can react
  window.dispatchEvent(new CustomEvent('rr:modechange', { detail: { mode: safe } }));
  return safe;
}

/* ----------------------------------------------------------------
   Recently viewed listings
---------------------------------------------------------------- */

export function getRecentlyViewed() {
  return lsRead(RECENT_KEY, []);
}

export function addRecentlyViewed(id) {
  if (!id) return;
  const list = getRecentlyViewed().filter(x => x !== id);
  list.unshift(id);
  lsWrite(RECENT_KEY, list.slice(0, 10));
}
