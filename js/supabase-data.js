/**
 * RoomRent — Phase 2 Supabase Data Service
 * Provides database queries and mutations over Supabase (with RLS)
 * while allowing existing demo fallback when unconfigured or offline.
 */

import { getSupabaseClient, isSupabaseConfigured, loadSupabaseEnv } from './supabase-client.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return UUID_RE.test(String(value || '').trim());
}

function normalizeListingRow(row) {
  if (!row) return null;
  const imgs = Array.isArray(row.images) ? row.images : [];
  const primaryImg = imgs[0]?.url || (typeof imgs[0] === 'string' ? imgs[0] : 'images/listings/room-1.jpg');
  const typeMap = {
    room: 'Private Room',
    studio: 'Private Studio',
    apartment: 'Shared Flat',
    hostel: 'Hostel Interior'
  };
  const facilities = (Array.isArray(row.facilities) ? row.facilities : []).map((f) =>
    typeof f === 'string' ? { icon: 'bi-check2-circle', label: f } : f
  );

  return {
    id: row.id,
    hostId: row.host_id,
    city: String(row.city || '').toLowerCase(),
    cityLabel: row.city || '',
    neighbourhood: row.neighbourhood || '',
    universityNear: row.campus_distance || row.neighbourhood || '',
    distanceKm: 1.0,
    distanceLabel: row.campus_distance || 'Near Campus',
    title: row.title || 'Untitled Room',
    description: row.description || '',
    propertyType: row.property_type || 'room',
    typeLabel: typeMap[row.property_type] || 'Private Room',
    rentPKR: Number(row.rent_pkr || 10000),
    rent_pkr: Number(row.rent_pkr || 10000),
    availability: row.is_available === false ? 'occupied' : 'available',
    availabilityLabel: row.is_available === false ? 'Occupied' : 'Available',
    furnishing: row.furnishing || 'furnished',
    bathrooms: row.bathrooms || 'attached',
    bedrooms: Number(row.bedrooms || 1),
    genderPref: row.gender_pref || 'any',
    lifestyle: Array.isArray(row.lifestyle) ? row.lifestyle : [],
    imageUrl: primaryImg,
    imageAlt: row.title || 'RoomRent accommodation',
    gallery: imgs.length
      ? imgs.map((g) => (typeof g === 'string' ? { url: g, alt: row.title || '' } : g))
      : [{ url: primaryImg, alt: row.title || '' }],
    facilities,
    status: row.status,
    source: 'supabase'
  };
}

export async function fetchApprovedListingsFromSupabase() {
  await loadSupabaseEnv();
  if (!isSupabaseConfigured()) return null;
  const supabase = await getSupabaseClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('room_listings')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (error || !Array.isArray(data) || data.length === 0) return null;
    return data.map(normalizeListingRow).filter(Boolean);
  } catch {
    return null;
  }
}

export async function fetchMyProfileFromSupabase() {
  const supabase = await getSupabaseClient();
  if (!supabase) return null;
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) return null;
  return data;
}

export async function updateMyProfileInSupabase(updates) {
  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false, skipped: true };
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return { ok: false, skipped: true };

  // Never send role, verification_status, or account_status from client profile form
  const payload = {
    full_name: updates.name,
    phone: updates.phone || null,
    university: updates.university || null,
    city: updates.city || null
  };

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', user.id)
    .select()
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  return { ok: true, profile: data };
}

export async function fetchSavedRoomIdsFromSupabase() {
  const supabase = await getSupabaseClient();
  if (!supabase) return null;
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return null;

  const { data, error } = await supabase
    .from('saved_rooms')
    .select('listing_id')
    .eq('user_id', user.id);

  if (error || !Array.isArray(data)) return null;
  return data.map((r) => r.listing_id);
}

export async function syncSavedRoomToSupabase(listingId, shouldSave) {
  if (!isUuid(listingId)) return { ok: false, skipped: true };
  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false, skipped: true };
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return { ok: false, skipped: true };

  if (shouldSave) {
    const { error } = await supabase
      .from('saved_rooms')
      .upsert({ user_id: user.id, listing_id: listingId }, { onConflict: 'user_id,listing_id' });
    return error ? { ok: false, error: error.message } : { ok: true };
  }

  const { error } = await supabase
    .from('saved_rooms')
    .delete()
    .eq('user_id', user.id)
    .eq('listing_id', listingId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function submitInquiryToSupabase(inquiry) {
  if (!isUuid(inquiry.listingId) || !isUuid(inquiry.hostId)) {
    return { ok: false, skipped: true };
  }
  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false, skipped: true };
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return { ok: false, skipped: true };

  const { data, error } = await supabase
    .from('inquiries')
    .insert({
      listing_id: inquiry.listingId,
      student_id: user.id,
      host_id: inquiry.hostId,
      sender_name: inquiry.senderName,
      sender_email: inquiry.senderContact,
      sender_phone: inquiry.senderContact,
      move_in_date: inquiry.moveInDate || null,
      message: inquiry.message
    })
    .select()
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  return { ok: true, inquiry: data };
}

export async function fetchStudentInquiriesFromSupabase() {
  const supabase = await getSupabaseClient();
  if (!supabase) return null;
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return null;

  const { data, error } = await supabase
    .from('inquiries')
    .select('id, listing_id, sender_name, message, status, created_at, move_in_date, room_listings(title, city, rent_pkr)')
    .eq('student_id', user.id)
    .order('created_at', { ascending: false });

  if (error || !Array.isArray(data)) return null;
  return data;
}

export async function fetchHostDashboardDataFromSupabase() {
  const supabase = await getSupabaseClient();
  if (!supabase) return null;
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return null;

  const [listingsRes, inquiriesRes] = await Promise.all([
    supabase
      .from('room_listings')
      .select('*')
      .eq('host_id', user.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('inquiries')
      .select('id, listing_id, sender_name, sender_email, message, status, created_at, room_listings(title)')
      .eq('host_id', user.id)
      .order('created_at', { ascending: false })
  ]);

  if (listingsRes.error || inquiriesRes.error) return null;
  return {
    listings: (listingsRes.data || []).map(normalizeListingRow).filter(Boolean),
    inquiries: inquiriesRes.data || []
  };
}

export async function submitListingToSupabase(payload) {
  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false, skipped: true };
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return { ok: false, skipped: true };

  const { data, error } = await supabase
    .from('room_listings')
    .insert({
      host_id: user.id,
      title: payload.title,
      description: payload.description || `${payload.title} in ${payload.neighbourhood || payload.city}.`,
      city: payload.cityLabel,
      neighbourhood: payload.neighbourhood || 'Campus District',
      property_type: payload.propertyType || 'room',
      rent_pkr: Number(payload.rentPKR || 10000),
      images: [{ url: payload.imageUrl || 'images/listings/room-4.jpg', alt: payload.title }],
      status: 'pending'
    })
    .select()
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  return { ok: true, listing: normalizeListingRow(data) };
}
