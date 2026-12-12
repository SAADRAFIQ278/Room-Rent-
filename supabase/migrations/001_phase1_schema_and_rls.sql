-- ============================================================================
-- RoomRent — Phase 1 Supabase PostgreSQL Schema, Constraints, Triggers & RLS
-- Tables:
--   1. profiles
--   2. room_listings
--   3. inquiries
--   4. saved_rooms
--   5. reports
--   6. verification_requests
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Shared Utility: updated_at trigger
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- Linked 1:1 with Supabase auth.users(id)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id                  uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name           text NOT NULL,
  email               text UNIQUE NOT NULL,
  role                text NOT NULL DEFAULT 'student'
                        CHECK (role IN ('student', 'host', 'admin')),
  city                text,
  university          text,
  phone               text,
  avatar_url          text,
  verification_status text NOT NULL DEFAULT 'unverified'
                        CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')),
  account_status      text NOT NULL DEFAULT 'active'
                        CHECK (account_status IN ('active', 'pending', 'suspended')),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Admin Privilege Helper (SECURITY DEFINER avoids infinite RLS recursion)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND account_status = 'active'
  );
$$;

-- ----------------------------------------------------------------------------
-- Anti-Privilege-Escalation Triggers on auth.users & public.profiles
-- Guarantees regular users cannot sign up or update themselves as 'admin'.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
BEGIN
  requested_role := lower(coalesce(NEW.raw_user_meta_data ->> 'role', 'student'));
  -- Strictly forbid self-assigning 'admin' on signup
  IF requested_role NOT IN ('student', 'host') THEN
    requested_role := 'student';
  END IF;

  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    coalesce(nullif(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    requested_role
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.prevent_privileged_profile_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow privileged DB sessions (SQL Editor / service_role) or active admins
  IF current_user IN ('postgres', 'service_role', 'supabase_admin') OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.verification_status IS DISTINCT FROM OLD.verification_status
     OR NEW.account_status IS DISTINCT FROM OLD.account_status THEN
    RAISE EXCEPTION 'Unauthorized: only administrators can modify role, verification_status, or account_status.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_guard_privileges ON public.profiles;
CREATE TRIGGER trg_profiles_guard_privileges
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_privileged_profile_updates();

-- ----------------------------------------------------------------------------
-- 2. ROOM LISTINGS
-- Owned by host_id -> public.profiles(id)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.room_listings (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id         uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title           text NOT NULL,
  description     text NOT NULL,
  city            text NOT NULL,
  neighbourhood   text NOT NULL,
  campus_distance text,
  property_type   text NOT NULL CHECK (property_type IN ('room', 'studio', 'apartment', 'hostel')),
  rent_pkr        integer NOT NULL CHECK (rent_pkr > 0),
  furnishing      text,
  bathrooms       text,
  bedrooms        integer NOT NULL DEFAULT 1 CHECK (bedrooms >= 1),
  gender_pref     text,
  images          jsonb NOT NULL DEFAULT '[]'::jsonb,
  facilities      text[] NOT NULL DEFAULT '{}'::text[],
  lifestyle       text[] NOT NULL DEFAULT '{}'::text[],
  status          text NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'approved', 'rejected', 'archived')),
  is_available    boolean NOT NULL DEFAULT true,
  moderation_note text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_room_listings_host_id ON public.room_listings(host_id);
CREATE INDEX IF NOT EXISTS idx_room_listings_city_status ON public.room_listings(city, status);

DROP TRIGGER IF EXISTS trg_room_listings_updated_at ON public.room_listings;
CREATE TRIGGER trg_room_listings_updated_at
  BEFORE UPDATE ON public.room_listings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.guard_listing_moderation_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('postgres', 'service_role', 'supabase_admin') OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  -- Hosts cannot self-approve listings on insert or update
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    NEW.moderation_note := NULL;
  ELSIF TG_OP = 'UPDATE' AND (NEW.status IS DISTINCT FROM OLD.status OR NEW.moderation_note IS DISTINCT FROM OLD.moderation_note) THEN
    IF NEW.status = 'archived' AND OLD.status = 'approved' THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Unauthorized: only administrators can approve or reject room listings.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_room_listings_guard_status ON public.room_listings;
CREATE TRIGGER trg_room_listings_guard_status
  BEFORE INSERT OR UPDATE ON public.room_listings
  FOR EACH ROW EXECUTE FUNCTION public.guard_listing_moderation_status();

-- ----------------------------------------------------------------------------
-- 3. INQUIRIES
-- Connects student_id + host_id -> public.profiles(id) & listing_id -> public.room_listings(id)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inquiries (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id   uuid NOT NULL REFERENCES public.room_listings(id) ON DELETE CASCADE,
  student_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  host_id      uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_name  text NOT NULL,
  sender_email text NOT NULL,
  sender_phone text,
  move_in_date date,
  message      text NOT NULL,
  status       text NOT NULL DEFAULT 'sent'
                 CHECK (status IN ('sent', 'replied', 'closed')),
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_listing_id ON public.inquiries(listing_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_student_id ON public.inquiries(student_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_host_id ON public.inquiries(host_id);

-- ----------------------------------------------------------------------------
-- 4. SAVED ROOMS
-- User bookmark shortlist (composite uniqueness prevents duplicate saves)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.saved_rooms (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES public.room_listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_saved_rooms_user_listing UNIQUE (user_id, listing_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_rooms_user_id ON public.saved_rooms(user_id);

-- ----------------------------------------------------------------------------
-- 5. REPORTS
-- Complaints submitted against listings by users; moderated by admins
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reports (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id  uuid NOT NULL REFERENCES public.room_listings(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category    text NOT NULL,
  details     text NOT NULL,
  status      text NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'resolved', 'dismissed')),
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_listing_id ON public.reports(listing_id);

-- ----------------------------------------------------------------------------
-- 6. VERIFICATION REQUESTS
-- Student campus ID and Property-Owner verification queue
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.verification_requests (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  applicant_type      text NOT NULL CHECK (applicant_type IN ('student', 'owner')),
  institution_or_city text NOT NULL,
  document_ref        text NOT NULL,
  document_url        text,
  notes               text,
  status              text NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by         uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at         timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_verification_requests_user_id ON public.verification_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_verification_requests_status ON public.verification_requests(status);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;

-- ---- profiles policies ----
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_insert_own_safe" ON public.profiles;
CREATE POLICY "profiles_insert_own_safe"
  ON public.profiles FOR INSERT
  WITH CHECK (
    auth.uid() = id
    AND role IN ('student', 'host')
    AND verification_status = 'unverified'
    AND account_status = 'active'
  );

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- ---- room_listings policies ----
DROP POLICY IF EXISTS "room_listings_select_approved_owner_or_admin" ON public.room_listings;
CREATE POLICY "room_listings_select_approved_owner_or_admin"
  ON public.room_listings FOR SELECT
  USING (status = 'approved' OR auth.uid() = host_id OR public.is_admin());

DROP POLICY IF EXISTS "room_listings_insert_owner_pending" ON public.room_listings;
CREATE POLICY "room_listings_insert_owner_pending"
  ON public.room_listings FOR INSERT
  WITH CHECK (
    (auth.uid() = host_id AND status = 'pending')
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "room_listings_update_owner_or_admin" ON public.room_listings;
CREATE POLICY "room_listings_update_owner_or_admin"
  ON public.room_listings FOR UPDATE
  USING (auth.uid() = host_id OR public.is_admin())
  WITH CHECK (auth.uid() = host_id OR public.is_admin());

DROP POLICY IF EXISTS "room_listings_delete_owner_or_admin" ON public.room_listings;
CREATE POLICY "room_listings_delete_owner_or_admin"
  ON public.room_listings FOR DELETE
  USING (auth.uid() = host_id OR public.is_admin());

-- ---- inquiries policies ----
DROP POLICY IF EXISTS "inquiries_select_participants_or_admin" ON public.inquiries;
CREATE POLICY "inquiries_select_participants_or_admin"
  ON public.inquiries FOR SELECT
  USING (auth.uid() = student_id OR auth.uid() = host_id OR public.is_admin());

DROP POLICY IF EXISTS "inquiries_insert_student" ON public.inquiries;
CREATE POLICY "inquiries_insert_student"
  ON public.inquiries FOR INSERT
  WITH CHECK (
    auth.uid() = student_id
    AND EXISTS (
      SELECT 1 FROM public.room_listings rl
      WHERE rl.id = listing_id
        AND rl.host_id = inquiries.host_id
        AND rl.status = 'approved'
    )
  );

DROP POLICY IF EXISTS "inquiries_update_host_or_admin" ON public.inquiries;
CREATE POLICY "inquiries_update_host_or_admin"
  ON public.inquiries FOR UPDATE
  USING (auth.uid() = host_id OR public.is_admin())
  WITH CHECK (auth.uid() = host_id OR public.is_admin());

-- ---- saved_rooms policies ----
DROP POLICY IF EXISTS "saved_rooms_manage_own" ON public.saved_rooms;
CREATE POLICY "saved_rooms_manage_own"
  ON public.saved_rooms FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ---- reports policies ----
DROP POLICY IF EXISTS "reports_select_reporter_or_admin" ON public.reports;
CREATE POLICY "reports_select_reporter_or_admin"
  ON public.reports FOR SELECT
  USING (auth.uid() = reporter_id OR public.is_admin());

DROP POLICY IF EXISTS "reports_insert_authenticated" ON public.reports;
CREATE POLICY "reports_insert_authenticated"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id AND status = 'pending');

DROP POLICY IF EXISTS "reports_update_admin_only" ON public.reports;
CREATE POLICY "reports_update_admin_only"
  ON public.reports FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ---- verification_requests policies ----
DROP POLICY IF EXISTS "verification_requests_select_owner_or_admin" ON public.verification_requests;
CREATE POLICY "verification_requests_select_owner_or_admin"
  ON public.verification_requests FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "verification_requests_insert_own_pending" ON public.verification_requests;
CREATE POLICY "verification_requests_insert_own_pending"
  ON public.verification_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

DROP POLICY IF EXISTS "verification_requests_update_admin_only" ON public.verification_requests;
CREATE POLICY "verification_requests_update_admin_only"
  ON public.verification_requests FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- ROLE GRANTS (Required alongside RLS for Supabase anon & authenticated roles)
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Public visitors (anon) can only read approved room listings (RLS filters rows)
REVOKE ALL ON TABLE public.profiles, public.room_listings, public.inquiries, public.saved_rooms, public.reports, public.verification_requests FROM anon, authenticated;

GRANT SELECT ON TABLE public.room_listings TO anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.room_listings TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.inquiries TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.saved_rooms TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.reports TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.verification_requests TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
