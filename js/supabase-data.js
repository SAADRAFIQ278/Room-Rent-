/**
 * RoomRent — Supabase Live Data & Storage Service
 * Handles real queries, mutations, and file uploads over Supabase + RLS.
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
    'shared-room': 'Shared Room',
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

    if (error || !Array.isArray(data)) return null;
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
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return { ok: false, error: 'Please sign in first.' };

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
  if (!user) return { ok: false, error: 'Please sign in to send an inquiry to this host.' };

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
    .select('id, listing_id, sender_name, message, status, created_at, move_in_date, room_listings(title, city, rent_pkr, images)')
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

export async function uploadListingPhotosToSupabase(files, title) {
  const list = Array.from(files || []).slice(0, 5);
  if (!list.length) return { ok: true, images: [] };

  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return { ok: false, error: 'Please sign in first.' };

  const uploaded = [];
  for (const file of list) {
    if (file.size > 5 * 1024 * 1024) {
      return { ok: false, error: `"${file.name}" exceeds the 5 MB image limit.` };
    }
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const safeSlug = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 40);
    const filePath = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeSlug}.${ext}`;

    const { error } = await supabase.storage
      .from('listing-photos')
      .upload(filePath, file, { cacheControl: '3600', upsert: false });

    if (error) {
      return {
        ok: false,
        error: `Photo upload failed (${error.message}). Make sure migration 003_storage_buckets_and_policies.sql was run in Supabase SQL Editor.`
      };
    }

    const { data: urlData } = supabase.storage.from('listing-photos').getPublicUrl(filePath);
    if (urlData?.publicUrl) {
      uploaded.push({ url: urlData.publicUrl, alt: title || 'Room photo' });
    }
  }

  return { ok: true, images: uploaded };
}

export async function submitListingToSupabase(payload) {
  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return { ok: false, error: 'Please sign in first.' };

  let images = [];
  if (payload.files && payload.files.length > 0) {
    const up = await uploadListingPhotosToSupabase(payload.files, payload.title);
    if (!up.ok) return up;
    images = up.images;
  }

  const rawType = payload.propertyType || 'room';
  const baseRow = {
    host_id: user.id,
    title: payload.title,
    description: payload.description || `${payload.title} in ${payload.neighbourhood || payload.cityLabel}.`,
    city: payload.cityLabel,
    neighbourhood: payload.neighbourhood || 'Campus District',
    campus_distance: payload.campusDistance || 'Near Campus',
    property_type: rawType,
    rent_pkr: Number(payload.rentPKR || 10000),
    images,
    status: 'pending'
  };

  let { data, error } = await supabase
    .from('room_listings')
    .insert(baseRow)
    .select()
    .maybeSingle();

  if (error && rawType === 'shared-room' && /property_type/i.test(error.message || '')) {
    const retry = await supabase
      .from('room_listings')
      .insert({ ...baseRow, property_type: 'room' })
      .select()
      .maybeSingle();
    data = retry.data;
    error = retry.error;
  }

  if (error) return { ok: false, error: error.message };
  return { ok: true, listing: normalizeListingRow(data) };
}

export async function toggleHostListingAvailability(listingId, isAvailable) {
  if (!isUuid(listingId)) return { ok: false, error: 'Invalid listing ID.' };
  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };

  const { error } = await supabase
    .from('room_listings')
    .update({ is_available: Boolean(isAvailable) })
    .eq('id', listingId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function submitReportToSupabase({ listingId, category, details }) {
  if (!isUuid(listingId)) return { ok: false, error: 'Reports require a live database listing.' };
  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return { ok: false, error: 'Please sign in first to report a listing.' };

  const { error } = await supabase
    .from('reports')
    .insert({
      listing_id: listingId,
      reporter_id: user.id,
      category,
      details,
      status: 'pending'
    });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function fetchMyVerificationRequestsFromSupabase() {
  const supabase = await getSupabaseClient();
  if (!supabase) return [];
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return [];

  const { data, error } = await supabase
    .from('verification_requests')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error || !Array.isArray(data)) return [];
  return data;
}

export async function submitVerificationRequestToSupabase({ applicantType, institutionOrCity, documentRef, notes, file }) {
  const supabase = await getSupabaseClient();
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user) return { ok: false, error: 'Please sign in first.' };

  let documentUrl = null;
  if (file) {
    if (file.size > 5 * 1024 * 1024) {
      return { ok: false, error: 'Document file exceeds 5 MB limit.' };
    }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 50);
    const path = `${user.id}/${Date.now()}-${safeName}`;
    const { error: upErr } = await supabase.storage
      .from('verification-docs')
      .upload(path, file, { cacheControl: '3600', upsert: false });
    if (upErr) {
      return { ok: false, error: `Document upload failed (${upErr.message}).` };
    }
    documentUrl = path;
  }

  const { data, error } = await supabase
    .from('verification_requests')
    .insert({
      user_id: user.id,
      applicant_type: applicantType === 'owner' ? 'owner' : 'student',
      institution_or_city: institutionOrCity,
      document_ref: documentRef,
      document_url: documentUrl,
      notes: notes || null,
      status: 'pending'
    })
    .select()
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  return { ok: true, request: data };
}
