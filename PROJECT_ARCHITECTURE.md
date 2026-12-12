# RoomRent — Project Architecture
**Version 1.0 · Established in Phase 1**

This document is the canonical technical blueprint for RoomRent. All future phases must be consistent with the decisions recorded here. Update this document whenever a significant architectural decision is made.

---

## 1. Product Overview

RoomRent is a student accommodation marketplace for Pakistani university students. It connects students looking for rooms, hostels, and shared apartments (Buyers) with property owners and landlords who have them (Sellers). A separate Admin experience handles platform moderation.

**Key distinction**: A single registered account can act as both Buyer and Seller. The user switches modes in-app; no second account is needed.

---

## 2. Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| Markup | HTML5 | Semantic, accessible |
| Styles | CSS3 + Bootstrap 5 | Custom tokens in `style.css`; Bootstrap for grid and utility classes |
| Scripting | Vanilla JavaScript (ES6+) | Modular scripts per page/feature; no bundler in Phase 1–2 |
| Backend / DB | Supabase (PostgreSQL) | Hosted Postgres, accessed via Supabase JS client |
| Authentication | Supabase Auth | Email/password; social login optional in later phase |
| File Storage | Supabase Storage | Property photos stored in `listing-photos` bucket |
| Realtime | Supabase Realtime | Inquiry notifications in later phase |
| Hosting | TBD (Vercel / Netlify / cPanel) | Static HTML + Supabase API calls |

**Not used**: React, Vue, TypeScript, Tailwind CSS, Node.js backend, Express, or any build pipeline until explicitly introduced.

---

## 3. User Roles and Permissions

### 3.1 Role Model

There are three permission levels, stored in `profiles.role`:

| Role value | Who | Access |
|---|---|---|
| `buyer_seller` | All registered users | Public pages, Buyer dashboard, Seller dashboard (own listings only) |
| `admin` | Platform staff only | All of the above + Admin dashboard, moderation tools |

`buyer_seller` is the default role on registration. There is no separate `buyer` or `seller` role — the distinction is a UI mode, not a permission boundary.

### 3.2 Mode vs. Role

| Concept | What it is | Where enforced |
|---|---|---|
| **Mode** (Buyer / Seller) | A UI context the user switches between | Client-side only; controls which dashboard and nav are shown |
| **Role** (`buyer_seller` / `admin`) | A security permission level | Database RLS policies; server-side enforcement |

Switching mode never changes the user's `role`. An admin can also use Buyer/Seller modes.

### 3.3 Admin Promotion

- A user's role is changed to `admin` only by an existing admin via a direct database operation or a protected admin API call.
- There is no "Become Admin" button in the UI.
- The RLS policy for admin-only tables checks `profiles.role = 'admin'` server-side.
- Frontend checks (hiding links, redirecting routes) are UX-only and not security controls.

---

## 4. Database Schema

### 4.1 Core Tables

```sql
-- User profiles (one row per Supabase Auth user)
CREATE TABLE profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT NOT NULL,
  phone       TEXT,
  avatar_url  TEXT,
  city        TEXT,                      -- e.g. 'Lahore', 'Karachi'
  university  TEXT,
  role        TEXT NOT NULL DEFAULT 'buyer_seller'
                   CHECK (role IN ('buyer_seller', 'admin')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Property listings (created by sellers)
CREATE TABLE listings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id        UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  description     TEXT,
  property_type   TEXT NOT NULL
                       CHECK (property_type IN ('room', 'hostel', 'apartment', 'shared')),
  city            TEXT NOT NULL,
  area            TEXT,                  -- e.g. 'Gulberg', 'DHA Phase 5'
  address         TEXT,
  rent_pkr        INTEGER NOT NULL,      -- stored as integer, formatted on display
  rent_period     TEXT NOT NULL DEFAULT 'month'
                       CHECK (rent_period IN ('month', 'week')),
  bedrooms        INTEGER,
  bathrooms       INTEGER,
  gender_pref     TEXT CHECK (gender_pref IN ('any', 'male', 'female')),
  furnishing      TEXT CHECK (furnishing IN ('furnished', 'semi', 'unfurnished')),
  available_from  DATE,
  is_available    BOOLEAN NOT NULL DEFAULT TRUE,
  is_published    BOOLEAN NOT NULL DEFAULT FALSE, -- draft until seller publishes
  is_approved     BOOLEAN NOT NULL DEFAULT TRUE,  -- admin can suspend
  view_count      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Listing photos (multiple per listing, stored in Supabase Storage)
CREATE TABLE listing_photos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id  UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,             -- path in Supabase Storage bucket
  is_cover    BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Saved / favourited listings (buyer activity)
CREATE TABLE saved_listings (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  listing_id  UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  saved_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, listing_id)
);

-- Inquiries from buyers to sellers
CREATE TABLE inquiries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id    UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  buyer_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  seller_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  message       TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending', 'replied', 'closed')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Inquiry replies
CREATE TABLE inquiry_replies (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id    UUID NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  sender_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  message       TEXT NOT NULL,
  sent_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 4.2 Currency Rule

`rent_pkr` is stored as a plain integer (e.g. `15000`). All formatting to `Rs. 15,000/month` happens in the JavaScript layer via `formatPKR()`. Never store formatted strings in the database.

### 4.3 Indexes (planned)

```sql
CREATE INDEX idx_listings_owner      ON listings(owner_id);
CREATE INDEX idx_listings_city       ON listings(city);
CREATE INDEX idx_listings_available  ON listings(is_available, is_published, is_approved);
CREATE INDEX idx_saved_user          ON saved_listings(user_id);
CREATE INDEX idx_inquiries_buyer     ON inquiries(buyer_id);
CREATE INDEX idx_inquiries_seller    ON inquiries(seller_id);
CREATE INDEX idx_listing_photos_lid  ON listing_photos(listing_id);
```

---

## 5. Row Level Security (RLS) Policies

All tables have RLS enabled. The following policies will be created in `supabase/schema.sql`.

### profiles
| Operation | Who can do it |
|---|---|
| SELECT | Any authenticated user can read their own row; admins can read all |
| INSERT | Handled automatically by the `handle_new_user` trigger on `auth.users` |
| UPDATE | User can update their own row only |
| DELETE | Admins only |

### listings
| Operation | Who can do it |
|---|---|
| SELECT (published, approved) | Anyone (public browse) |
| SELECT (unpublished / draft) | Owner only |
| INSERT | Any authenticated user (they become owner) |
| UPDATE | Owner only; admins can update `is_approved` |
| DELETE | Owner only; admins can delete any |

### listing_photos
| Operation | Who can do it |
|---|---|
| SELECT | Public (if listing is public) |
| INSERT / UPDATE / DELETE | Listing owner only |

### saved_listings
| Operation | Who can do it |
|---|---|
| SELECT / INSERT / DELETE | User matching `user_id` only |

### inquiries
| Operation | Who can do it |
|---|---|
| SELECT | `buyer_id` or `seller_id` of that row; admins can read all |
| INSERT | Authenticated users (as buyer); cannot inquire on own listing |
| UPDATE (status) | `seller_id` or admins only |
| DELETE | Admins only |

### inquiry_replies
| Operation | Who can do it |
|---|---|
| SELECT | Participants of the parent inquiry |
| INSERT | Participants of the parent inquiry |
| DELETE | Admins only |

### Admin-level access pattern

```sql
-- Helper function (added to Supabase)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER;
```

All admin policies call `is_admin()`. `SECURITY DEFINER` ensures the function runs with elevated rights to read `profiles`, not the caller's rights.

---

## 6. Supabase Storage

### Bucket: `listing-photos`

- **Visibility**: Public (photos are publicly viewable once a listing is published).
- **Upload path pattern**: `{owner_id}/{listing_id}/{filename}`
- **Allowed MIME types**: `image/jpeg`, `image/png`, `image/webp`
- **Max file size**: 5 MB per photo
- **Storage RLS**: Only the authenticated owner (`owner_id` matches `auth.uid()`) can upload, replace, or delete files in their own folder.

The `storage_path` value stored in `listing_photos` is the relative path within the bucket. The public URL is constructed in JS:

```js
const { data } = supabase.storage
  .from('listing-photos')
  .getPublicUrl(photo.storage_path);
```

---

## 7. Authentication Flow

### Registration
1. User submits email + password on `auth.html`.
2. Supabase Auth creates a record in `auth.users`.
3. A Postgres trigger `handle_new_user` fires and inserts a row into `profiles` with `role = 'buyer_seller'`.
4. User is redirected to the buyer dashboard (default starting mode).

### Login
1. User submits credentials; Supabase Auth returns a session JWT.
2. The JWT is stored in `localStorage` by the Supabase JS client.
3. `auth.js` reads the session on every page load and redirects unauthenticated users away from protected routes.

### Mode Switching (Buyer ↔ Seller)
1. User clicks the mode switcher in the nav.
2. `mode-switcher.js` reads the current mode from `sessionStorage`.
3. Updates the UI context — sidebar items, page heading, body class — without a page reload.
4. Persists the last active mode in `localStorage` so it survives a refresh.
5. No Supabase call is made; this is purely client-side context state.

### Admin Access
1. Admin navigates to `/admin/dashboard.html`.
2. `auth.js` fetches the user's `profiles.role`.
3. If role ≠ `'admin'`, redirect to `/index.html` with no error detail.
4. The Supabase RLS policies independently enforce this at the data layer.

### Logout
1. `supabase.auth.signOut()` is called.
2. Session is cleared from `localStorage`.
3. User is redirected to `index.html`.

---

## 8. Frontend Module Map

```
js/
├── utils.js          formatPKR(), formatDate(), debounce(), truncateText()
├── auth.js           initAuth(), requireAuth(), requireAdmin(), getProfile(), signOut()
├── mode-switcher.js  getActiveMode(), setMode('buyer'|'seller'), renderModeUI()
├── main.js           Landing page scroll reveals, hero search, nav scroll behaviour
│
├── listings.js       fetchListings(), renderCard(), applyFilters(), handlePagination()
├── listing-detail.js fetchListing(), renderGallery(), handleInquiry()
│
├── buyer/
│   ├── dashboard.js  loadSavedCount(), loadRecentInquiries()
│   └── saved.js      fetchSaved(), removeSaved()
│
├── seller/
│   ├── dashboard.js  loadMyListings(), loadStats()
│   ├── listing-form.js  handlePhotoUpload(), submitListing(), validateRentPKR()
│   └── inquiries.js  loadInquiries(), replyToInquiry()
│
└── admin/
    ├── dashboard.js  loadPlatformStats()
    └── moderation.js approveListing(), suspendListing(), banUser()
```

Each module imports a shared `supabaseClient` instance initialised once in `utils.js` using the public (anon) key only. The service-role key is never present in frontend code.

---

## 9. Supabase Client Initialisation

```js
// js/utils.js (excerpt)
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

const SUPABASE_URL  = 'YOUR_SUPABASE_PROJECT_URL';   // replace in Phase 2
const SUPABASE_ANON = 'YOUR_SUPABASE_ANON_KEY';      // public anon key only

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON);
```

**Security note**: Only the `anon` key is used in the browser. It is safe to expose. RLS policies are what restrict data access. The `service_role` key is never committed to this repository.

---

## 10. City and Demo Data

Pakistani university cities used throughout the product:

| City | Universities nearby |
|---|---|
| Lahore | LUMS, UET, PU, FAST, COMSATS |
| Karachi | IBA, NED, UBIT, IQRA |
| Islamabad | NUST, COMSATS, QAU, SZABIST |
| Faisalabad | UAF, GCU Faisalabad |
| Peshawar | UET Peshawar, University of Peshawar |
| Multan | BZU, NFC |

Demo listings use these cities with realistic PKR rent ranges:

| Property type | Typical PKR range/month |
|---|---|
| Single room (basic) | Rs. 6,000 – Rs. 12,000 |
| Single room (furnished) | Rs. 12,000 – Rs. 22,000 |
| Hostel bed | Rs. 5,000 – Rs. 9,000 |
| Shared apartment (per person) | Rs. 8,000 – Rs. 18,000 |
| Studio / self-contained | Rs. 18,000 – Rs. 40,000 |

---

## 11. Development Phases

| Phase | Scope | Status |
|---|---|---|
| **Phase 1** | Design tokens, CSS foundation, architecture docs | ✅ Complete |
| **Phase 2** | Landing page (`index.html`), Auth page, shared nav, `utils.js`, `auth.js`, mode-switcher, Supabase schema + RLS | ⏳ Next |
| **Phase 3** | Public listings browse (`listings.html`), single listing detail (`listing-detail.html`), search + filters | Planned |
| **Phase 4** | Buyer dashboard — saved rooms, inquiries, preferences | Planned |
| **Phase 5** | Seller dashboard — create/edit listings, photo uploads, manage availability, respond to inquiries | Planned |
| **Phase 6** | Admin dashboard — moderation, user management, platform stats | Planned |
| **Phase 7** | Realtime inquiry notifications, polish, performance, full test pass | Planned |

---

## 12. Security Checklist (enforced throughout)

- [ ] Supabase `service_role` key never in frontend code
- [ ] All tables have RLS enabled
- [ ] `is_admin()` helper used for elevated permissions; never rely on client-provided role claims
- [ ] Admin routes redirect non-admins at the JS layer AND at the data layer
- [ ] Users cannot modify `profiles.role` via client API
- [ ] Sellers can only update/delete their own listings (`owner_id = auth.uid()`)
- [ ] Photo upload paths scoped to `{owner_id}/` in Storage
- [ ] Inquiry access limited to the two participants
- [ ] No raw SQL with user-interpolated strings; always use Supabase parameterised query builder
- [ ] Input validation on all form fields before Supabase calls
- [ ] `rent_pkr` validated as a positive integer before insert/update

---

*Architecture document maintained by the RoomRent product team. Update when any system-level decision changes.*
