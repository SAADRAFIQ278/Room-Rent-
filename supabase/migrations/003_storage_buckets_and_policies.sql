-- ============================================================================
-- RoomRent — Phase 3 Supabase Storage Buckets & Policies + Property Type Update
-- Creates:
--   1. Public 'listing-photos' bucket for room accommodation photos
--   2. Private 'verification-docs' bucket for student / landlord ID uploads
--   3. Allows 'shared-room' in room_listings.property_type
-- ============================================================================

-- Allow 'shared-room' in room_listings.property_type check constraint
DO $$
DECLARE
  cname text;
BEGIN
  SELECT conname INTO cname
  FROM pg_constraint
  WHERE conrelid = 'public.room_listings'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) LIKE '%property_type%';
  IF cname IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.room_listings DROP CONSTRAINT %I', cname);
  END IF;
END $$;

ALTER TABLE public.room_listings
  ADD CONSTRAINT room_listings_property_type_check
  CHECK (property_type IN ('room', 'shared-room', 'studio', 'apartment', 'hostel'));

-- Create Storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('listing-photos', 'listing-photos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('verification-docs', 'verification-docs', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS policies for listing-photos (public view; authenticated owner upload/delete)
DROP POLICY IF EXISTS "listing_photos_public_read" ON storage.objects;
CREATE POLICY "listing_photos_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'listing-photos');

DROP POLICY IF EXISTS "listing_photos_auth_insert" ON storage.objects;
CREATE POLICY "listing_photos_auth_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'listing-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "listing_photos_owner_delete" ON storage.objects;
CREATE POLICY "listing_photos_owner_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'listing-photos'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

-- Storage RLS policies for verification-docs (owner or admin only)
DROP POLICY IF EXISTS "verification_docs_owner_or_admin_read" ON storage.objects;
CREATE POLICY "verification_docs_owner_or_admin_read"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'verification-docs'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

DROP POLICY IF EXISTS "verification_docs_owner_insert" ON storage.objects;
CREATE POLICY "verification_docs_owner_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'verification-docs'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
