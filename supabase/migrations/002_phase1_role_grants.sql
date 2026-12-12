-- ============================================================================
-- RoomRent — Phase 1 Role Grants (run if tables were created without GRANTs)
-- Safe and idempotent to run in Supabase SQL Editor.
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;

REVOKE ALL ON TABLE
  public.profiles,
  public.room_listings,
  public.inquiries,
  public.saved_rooms,
  public.reports,
  public.verification_requests
FROM anon, authenticated;

-- Unauthenticated visitors can only read approved listings (enforced by RLS)
GRANT SELECT ON TABLE public.room_listings TO anon;

-- Signed-in users rely on RLS policies per operation
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.room_listings TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.inquiries TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.saved_rooms TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.reports TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.verification_requests TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
