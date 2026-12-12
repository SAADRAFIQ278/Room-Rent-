# RoomRent — Supabase Phase 1 Setup

This directory contains the Phase 1 database schema and environment configuration for connecting RoomRent to Supabase while preserving existing demo functionality.

## 1. Configure Environment Variables

1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Fill in your Supabase project values in `.env`:
   - `SUPABASE_URL` (from Supabase Dashboard -> Project Settings -> API)
   - `SUPABASE_ANON_KEY` (public `anon` key only)
   - **Never** expose `SUPABASE_SERVICE_ROLE_KEY` in frontend JavaScript.
3. Generate the git-ignored browser config file (`js/supabase-env.js`):
   ```powershell
   node scripts/generate-supabase-config.mjs
   ```

## 2. Create Tables, Foreign Keys, Triggers & RLS Policies

Run `supabase/migrations/001_phase1_schema_and_rls.sql` inside **Supabase Dashboard -> SQL Editor** (or via `supabase db push` once Supabase CLI is linked).

This creates:
- `public.profiles` (linked to `auth.users`)
- `public.room_listings` (linked to `profiles.id`)
- `public.inquiries` (linked to `room_listings.id` and `profiles.id`)
- `public.saved_rooms` (linked to `profiles.id` and `room_listings.id`, unique per user/listing)
- `public.reports` (linked to `room_listings.id` and `profiles.id`)
- `public.verification_requests` (linked to `profiles.id`)

## 3. Admin Protection

- `handle_new_user()` trigger forces any non-standard signup `role` metadata (including `'admin'`) to `'student'`.
- `prevent_privileged_profile_updates()` trigger rejects any non-admin user attempting to change `role`, `verification_status`, or `account_status`.
- RLS policies restrict moderation (`reports` updates, `verification_requests` reviews, `room_listings` approval/rejection) strictly to active admins (`public.is_admin()`).

### Promoting Your First Admin Securely (SQL Editor Only)
Run this manually inside the Supabase SQL Editor after creating your admin user account:

```sql
UPDATE public.profiles
SET role = 'admin', verification_status = 'verified', account_status = 'active'
WHERE email = 'your-admin-email@example.com';
```
