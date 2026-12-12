/**
 * RoomRent — Phase 1 Supabase Connection Layer
 *
 * Connects using public environment configuration generated into js/supabase-env.js
 * from SUPABASE_URL and SUPABASE_ANON_KEY (or bundler env vars if adopted later).
 *
 * SECURITY:
 *   - Never reads, stores, or accepts SUPABASE_SERVICE_ROLE_KEY in frontend code.
 *   - Safe to import without breaking existing demo functionality when unconfigured.
 */

export async function loadSupabaseEnv() {
  if (typeof window !== 'undefined' && !window.__RR_SUPABASE_ENV__) {
    try {
      await import('./supabase-env.js');
    } catch {
      /* js/supabase-env.js not generated yet — stay in demo mode */
    }
  }
  return getSupabaseConfig();
}

export function getSupabaseConfig() {
  const globalEnv = (typeof window !== 'undefined' && window.__RR_SUPABASE_ENV__) || {};
  const url = String(globalEnv.url || '').trim();
  const anonKey = String(globalEnv.anonKey || '').trim();

  return Object.freeze({
    url,
    anonKey,
    configured: Boolean(url && anonKey)
  });
}

export function isSupabaseConfigured() {
  return getSupabaseConfig().configured;
}

/**
 * Lazy-load @supabase/supabase-js browser ESM client only when configured.
 * Falls back gracefully to null while Phase 1 runs alongside local demo mode.
 */
let cachedClientPromise = null;

export async function getSupabaseClient() {
  const { url, anonKey, configured } = await loadSupabaseEnv();
  if (!configured) return null;

  if (!cachedClientPromise) {
    cachedClientPromise = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')
      .then(({ createClient }) =>
        createClient(url, anonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        })
      )
      .catch((err) => {
        cachedClientPromise = null;
        console.warn('[RoomRent] Supabase client unavailable; keeping demo mode.', err);
        return null;
      });
  }

  return cachedClientPromise;
}

/**
 * Minimal health check helper (optional diagnostic, returns boolean).
 */
export async function testSupabaseConnection() {
  const { url, anonKey, configured } = await loadSupabaseEnv();
  if (!configured) {
    return { ok: false, mode: 'demo', reason: 'SUPABASE_URL or SUPABASE_ANON_KEY not configured.' };
  }
  try {
    const headers = { apikey: anonKey };
    if (!anonKey.startsWith('sb_publishable_')) {
      headers.Authorization = `Bearer ${anonKey}`;
    }
    const res = await fetch(`${url.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '')}/rest/v1/room_listings?select=id&limit=1`, {
      headers
    });
    return { ok: res.ok, status: res.status, mode: 'supabase' };
  } catch (err) {
    return { ok: false, mode: 'supabase', reason: err?.message || 'Network error' };
  }
}
