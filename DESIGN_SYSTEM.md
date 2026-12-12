# RoomRent — Design System
**Version 1.2 · Phase 1 Foundation**

---

## 1. Brand Concept

RoomRent is a student accommodation marketplace for Pakistani university students. One account lets you search for a room or list one — no second sign-up required. The platform connects students looking for affordable rooms, hostels, and shared apartments with the property owners and landlords who have them.

The product should feel like a helpful friend who knows every decent listing in the city: warm, honest, a little editorial, and completely reliable.

The visual identity leans into the feeling of *arrival* — stepping into a calm, well-lit space for the first time. Clean surfaces, considered light, a sense that someone took care of the details.

---

## 2. Color Palette

### Philosophy
Warm ivory backgrounds prevent the sterile feel of pure white. Forest green carries associations of growth, calm, and trustworthiness without feeling corporate. Charcoal replaces harsh black in typography. Warm stone and muted terracotta provide accent depth without competing with the primary green.

### Token Reference

| Token | Value | Usage |
|---|---|---|
| `--clr-bg` | `#F8F5F0` | Primary page background (warm ivory) |
| `--clr-surface` | `#FFFFFF` | Cards, modals, elevated surfaces |
| `--clr-surface-raised` | `#FDFCFA` | Slightly lifted panels, hero sections |
| `--clr-border` | `#E8E2D9` | Dividers, card outlines |
| `--clr-border-subtle` | `#F0ECE6` | Very light separators |
| | | |
| `--clr-primary` | `#2D6A4F` | Forest green — CTAs, links, focus rings |
| `--clr-primary-light` | `#52B788` | Hover state, badges, success indicators |
| `--clr-primary-xlight` | `#D8F3DC` | Tinted backgrounds, tag chips |
| `--clr-primary-dark` | `#1B4332` | Pressed state, dark headers |
| | | |
| `--clr-accent` | `#B5824A` | Warm amber — prices, highlighted counts |
| `--clr-accent-light` | `#F0DFC2` | Tinted price badges |
| | | |
| `--clr-text-primary` | `#1C1C1E` | Headings, high-emphasis copy |
| `--clr-text-secondary` | `#4A4A52` | Body text, descriptions |
| `--clr-text-muted` | `#8A8A96` | Labels, captions, placeholders |
| `--clr-text-inverse` | `#FFFFFF` | Text on dark/green backgrounds |
| | | |
| `--clr-danger` | `#C0392B` | Errors, destructive actions |
| `--clr-warning` | `#E67E22` | Warnings |
| `--clr-success` | `#27AE60` | Confirmations |
| | | |
| `--clr-overlay` | `rgba(28,28,30,0.45)` | Modal backdrops, image overlays |
| `--clr-scrim` | `rgba(28,28,30,0.06)` | Subtle tinted panel overlays |

---

## 3. Typography

### Typefaces

| Role | Family | Rationale |
|---|---|---|
| **Display / Headings** | `'DM Serif Display', Georgia, serif` | Warm, editorial serif gives the product a considered, premium feel. Pairs well with clean sans-serif body. |
| **Body / UI** | `'Inter', 'Segoe UI', system-ui, sans-serif` | Highly legible at small sizes; feels modern without being cold. Widely available via Google Fonts. |
| **Monospace / Prices** | `'DM Mono', monospace` | Used exclusively for PKR prices to add tabular clarity and a small editorial touch. |

### Scale

| Token | Size | Weight | Line Height | Usage |
|---|---|---|---|---|
| `--text-display` | `3.5rem / 56px` | 400 (serif) | 1.1 | Hero headline |
| `--text-h1` | `2.75rem / 44px` | 400 (serif) | 1.15 | Section titles |
| `--text-h2` | `2rem / 32px` | 400 (serif) | 1.2 | Sub-section titles |
| `--text-h3` | `1.375rem / 22px` | 600 (sans) | 1.3 | Card titles, feature heads |
| `--text-h4` | `1.125rem / 18px` | 600 (sans) | 1.35 | Labels, minor headings |
| `--text-body-lg` | `1.0625rem / 17px` | 400 | 1.65 | Introductory paragraphs |
| `--text-body` | `0.9375rem / 15px` | 400 | 1.6 | Standard body |
| `--text-sm` | `0.8125rem / 13px` | 400 | 1.5 | Captions, meta info |
| `--text-xs` | `0.6875rem / 11px` | 500 | 1.45 | Tags, overlines, badges |
| `--text-price` | `1.25rem / 20px` | 500 (mono) | 1.2 | PKR prices |

### Tracking & Overlines
- Display and H1 headings: `letter-spacing: -0.02em`
- Overline labels (CITY, AVAILABLE, etc.): `letter-spacing: 0.12em; text-transform: uppercase; font-size: var(--text-xs)`

---

## 4. Spacing Scale

An 8px base grid. All spacing tokens are multiples of 4px.

| Token | Value | Common use |
|---|---|---|
| `--space-1` | `4px` | Icon nudges, tight gaps |
| `--space-2` | `8px` | Inline padding, tag gaps |
| `--space-3` | `12px` | Small gaps, compact padding |
| `--space-4` | `16px` | Card inner padding (tight) |
| `--space-5` | `20px` | Default button padding |
| `--space-6` | `24px` | Card padding |
| `--space-8` | `32px` | Section sub-gaps |
| `--space-10` | `40px` | Component vertical spacing |
| `--space-12` | `48px` | Section padding (mobile) |
| `--space-16` | `64px` | Section padding (desktop) |
| `--space-20` | `80px` | Large section breaks |
| `--space-24` | `96px` | Hero section top space |
| `--space-32` | `128px` | Maximum vertical rhythm |

---

## 5. Border Radius

| Token | Value | Usage |
|---|---|---|
| `--radius-sm` | `6px` | Inputs, small chips |
| `--radius-md` | `10px` | Buttons, badges |
| `--radius-lg` | `16px` | Cards, panels |
| `--radius-xl` | `24px` | Image containers, large cards |
| `--radius-2xl` | `32px` | Hero cards, feature blocks |
| `--radius-pill` | `999px` | Tags, filter pills, avatars |
| `--radius-circle` | `50%` | Avatar images |

---

## 6. Shadow System

Shadows are warm-tinted (slight amber-brown bias) to harmonize with the ivory background rather than using cold grey.

| Token | Value | Usage |
|---|---|---|
| `--shadow-xs` | `0 1px 3px rgba(28,28,30,0.08)` | Subtle input elevation |
| `--shadow-sm` | `0 2px 8px rgba(28,28,30,0.08), 0 1px 2px rgba(28,28,30,0.04)` | Default card resting shadow |
| `--shadow-md` | `0 4px 16px rgba(28,28,30,0.10), 0 2px 4px rgba(28,28,30,0.06)` | Cards on hover |
| `--shadow-lg` | `0 8px 32px rgba(28,28,30,0.12), 0 4px 8px rgba(28,28,30,0.06)` | Floating panels, map cards |
| `--shadow-xl` | `0 16px 48px rgba(28,28,30,0.14), 0 6px 12px rgba(28,28,30,0.07)` | Modals, drawers |
| `--shadow-inset` | `inset 0 1px 3px rgba(28,28,30,0.08)` | Pressed state, inset inputs |
| `--shadow-green` | `0 4px 20px rgba(45,106,79,0.22)` | Primary CTA button glow |
| `--shadow-green-lg` | `0 8px 32px rgba(45,106,79,0.28)` | Hero CTA hover state |

---

## 7. Motion & Animation

### Principles
1. **Purposeful** — Every animation communicates state change or guides attention. No decoration-only motion.
2. **Fast feedback** — Interactive elements respond within 120ms. Perception of snappiness is critical on mobile.
3. **Gentle reveals** — Page content fades and shifts upward on enter; never pops or jumps.
4. **Respect preferences** — All non-essential animations are disabled for `prefers-reduced-motion: reduce`.

### Easing Functions

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Elements entering the screen |
| `--ease-in-out` | `cubic-bezier(0.37, 0, 0.63, 1)` | Elements moving between states |
| `--ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Micro-interactions (badge, pill) |
| `--ease-linear` | `linear` | Loaders, progress bars |

### Duration Scale

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | `80ms` | Focus rings, active states |
| `--dur-fast` | `140ms` | Button hover, icon swap |
| `--dur-normal` | `240ms` | Card hover, dropdown open |
| `--dur-slow` | `380ms` | Modal open, page transition |
| `--dur-reveal` | `560ms` | Content reveal on scroll |

### Defined Interactions
- **Card hover**: translate Y –4px, shadow escalates from `--shadow-sm` to `--shadow-md`. Duration `--dur-normal`.
- **Button hover**: shadow escalates to `--shadow-green`; background lightens slightly. Duration `--dur-fast`.
- **Button press (active)**: translate Y +1px, shadow reduces to `--shadow-xs`. Duration `--dur-instant`.
- **Image reveal on scroll**: opacity 0→1, translateY 20px→0 using `--ease-out` and `--dur-reveal`.
- **Nav items**: underline grows from center using `scaleX` transform. Duration `--dur-fast`.
- **Filter pill select**: background fills with `--clr-primary-xlight`, border shifts to `--clr-primary`. Duration `--dur-fast`.

---

## 8. Elevation Model (3D Depth)

RoomRent uses a three-layer elevation model to create a sense of physical depth without relying on heavy glassmorphism or constant blur.

| Layer | Z-level | Visual treatment |
|---|---|---|
| **Ground** | 0 | `--clr-bg` ivory background; no shadow |
| **Surface** | 1 | White cards, `--shadow-sm`, 1px border `--clr-border` |
| **Raised** | 2 | Sticky nav, filter bars, `--shadow-md`, no visible border |
| **Float** | 3 | Dropdown menus, map pins, `--shadow-lg` |
| **Overlay** | 4 | Modals, drawers, `--shadow-xl` + backdrop scrim |

Cards use `will-change: transform` only during hover (added via JS class) to avoid unnecessary compositing layers.

---

## 9. Iconography

- **Library**: [Phosphor Icons](https://phosphoricons.com/) — consistent weight, friendly geometry, available as an ES module or CDN.
- **Stroke weight**: Regular (1.5px equivalent) for UI icons; Bold for empty/error states.
- **Size grid**: 16px (inline), 20px (default UI), 24px (feature icons), 32px (illustration-scale).
- Icons are never used decoratively without an accompanying label or `aria-label`.

---

## 10. Photography Direction

- **Subject**: Real-looking student rooms, hostels, shared kitchens, and neighborhood streets in Pakistani university cities (Lahore, Karachi, Islamabad, Faisalabad).
- **Quality cues**: Natural light, slightly warm color grading, high resolution. No stock-photo-obvious staging.
- **Aspect ratios**: Listing cards → 4:3. Hero banner → 16:7. Profile photos → 1:1 (circle crop).
- **Overlay treatment**: Gradient overlay `linear-gradient(to top, rgba(28,28,30,0.55) 0%, transparent 55%)` on cards for legible text-over-image.
- **Placeholder strategy**: Use CSS gradient placeholders with a subtle shimmer until images load.

---

## 11. Currency — Pakistani Rupees (PKR)

All monetary values in RoomRent are displayed in Pakistani Rupees (PKR). No other currency is used for property prices anywhere in the product.

### Display Format

| Context | Format | Example |
|---|---|---|
| Listing card | `Rs. [amount]/month` | `Rs. 15,000/month` |
| Listing detail page | `Rs. [amount] per month` | `Rs. 22,500 per month` |
| Search filter range | `Rs. [min] – Rs. [max]` | `Rs. 8,000 – Rs. 30,000` |
| Seller dashboard | `Rs. [amount]` | `Rs. 18,000` |
| Admin tables | `Rs. [amount]` | `Rs. 12,500` |

- Use `Rs.` as the prefix (common Pakistani shorthand; avoid ₨ for screen legibility).
- Separate thousands with a comma: `15,000` not `15000`.
- Never append `.00` to whole PKR amounts — it adds visual noise without value.
- Store rent as an integer in the database (`rent_pkr INT NOT NULL`). Format for display in JavaScript only.

### JavaScript Formatting Utility (planned in `js/utils.js`)

```js
// Format a numeric PKR amount for display
function formatPKR(amount) {
  if (typeof amount !== 'number' || isNaN(amount)) return '—';
  return 'Rs. ' + amount.toLocaleString('en-PK');
}

// e.g. formatPKR(15000) → "Rs. 15,000"
```

### CSS Price Style
Prices use `var(--font-mono)` and `var(--clr-accent)` (warm amber) throughout the product. The `Rs.` prefix uses the body font at a smaller size to reduce visual weight.

---

## 12. Account Model — One Account, Two Modes

A registered user has a single Supabase Auth account. They can operate in **Buyer Mode** or **Seller Mode** within the same session, and switch between them freely without logging out or creating a second account.

### Mode Definitions

| Mode | What it includes |
|---|---|
| **Buyer Mode** | Search and browse listings, save favourites, send inquiries, request visits, manage search preferences |
| **Seller Mode** | Create and edit listings, upload property photos, set and update rent in PKR, manage availability, respond to inquiries |

### Switching Modes

- A mode switcher is displayed in the account navigation / dashboard header.
- On switch, the UI context (sidebar, navigation items, page title) changes to reflect the active mode.
- No page reload is required; the switch is a client-side context change.
- The same `user_id`, email, and profile data are shared across both modes.
- Switching to Seller Mode for the first time may prompt the user to confirm they want to list a property — a one-time activation step.

### What Does Not Change on Mode Switch

- `user_id` (Supabase Auth UID)
- Email address and phone number
- Profile photo and display name
- Saved rooms (visible in Buyer Mode only, but stored against the same account)

### Admin Access — Separate and Elevated

Admin is not a "mode" that ordinary users can switch into. It is a separate permission level:

- Assigned in the database by a super-admin (never self-assignable via the UI).
- Enforced through Supabase Row Level Security (RLS) and a `role` column in the `profiles` table.
- The admin dashboard is at a protected route unreachable from normal navigation.
- Ordinary `buyer/seller` role users receive a 403 / redirect if they attempt to access admin routes.
- Frontend visibility checks are a UX convenience only — the backend enforces the rule.

---

## 13. Component Patterns (Summary)

Full component implementations will be built in Phase 2+. This section records the intended patterns.

### Cards
- Listing card: 4:3 image top, inner padding `--space-6`, price displayed in amber mono, district tag overlaid bottom-left.
- Flatmate card: portrait-orientation, square crop, simple grid layout.

### Buttons
- **Primary**: Filled `--clr-primary`, text `--clr-text-inverse`, radius `--radius-md`, min-height 48px.
- **Secondary**: White fill, `--clr-primary` border (1.5px), `--clr-primary` text.
- **Ghost**: No fill or border, `--clr-primary` text, underline on hover.
- **Danger**: `--clr-danger` fill, white text.

### Navigation
- Sticky top bar, white surface `--shadow-sm` on scroll, logo left, links center, auth CTAs right.
- Mode switcher pill (Buyer / Seller) in the authenticated nav, right of center.
- Mobile: hamburger → off-canvas drawer from right.

### Forms & Inputs
- Height 48px, radius `--radius-sm`, border `--clr-border`, focus ring 2px `--clr-primary` (not outline).
- Search bar in hero: prominent, elevated, with an inline CTA button.
- Rent input: always accompanied by a `Rs.` prefix label and `/month` suffix label.

### Tags / Badges
- Pill shape, `--radius-pill`, `--text-xs`, uppercase, letter-spaced.
- Green variant: `--clr-primary-xlight` background, `--clr-primary` text.
- Amber variant: `--clr-accent-light` background, `--clr-accent` text (for prices/availability).

### Mode Switcher
- Appears in authenticated navigation and dashboard headers.
- Segmented control or toggle: `Buyer` | `Seller`.
- Active mode uses filled `--clr-primary` background, inactive is ghost.
- Switching triggers a smooth context transition, not a page reload.

---

## 14. Accessibility Baseline

- Minimum contrast ratio: 4.5:1 for body text, 3:1 for large text and UI components (WCAG 2.1 AA).
- All interactive elements have visible focus indicators (2px `--clr-primary` outline, 2px offset).
- Touch targets ≥ 44×44px on mobile.
- All images carry descriptive `alt` text; decorative images use `alt=""`.
- Semantic HTML5 landmarks: `<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`, `<article>`.
- `prefers-reduced-motion` respected via a single CSS media query block.

---

## 15. File Structure (Planned)

```
RoomRent Website/
├── index.html                  ← Public landing page (Phase 2)
├── auth.html                   ← Sign up / Log in (Phase 2)
├── listings.html               ← Public browse listings (Phase 3)
├── listing-detail.html         ← Public single listing (Phase 3)
│
├── buyer/
│   ├── dashboard.html          ← Buyer home (Phase 4)
│   ├── saved.html              ← Saved rooms (Phase 4)
│   ├── inquiries.html          ← Sent inquiries (Phase 4)
│   └── preferences.html        ← Search preferences (Phase 4)
│
├── seller/
│   ├── dashboard.html          ← Seller home (Phase 5)
│   ├── listings.html           ← Manage listings (Phase 5)
│   ├── listing-new.html        ← Create listing + photo upload (Phase 5)
│   ├── listing-edit.html       ← Edit listing (Phase 5)
│   └── inquiries.html          ← Received inquiries (Phase 5)
│
├── admin/
│   ├── dashboard.html          ← Admin overview (Phase 6)
│   ├── listings.html           ← Review/moderate listings (Phase 6)
│   ├── users.html              ← User management (Phase 6)
│   └── reports.html            ← Reported content (Phase 6)
│
├── style.css                   ← Design tokens + base styles (Phase 1 ✓)
├── DESIGN_SYSTEM.md            ← This document (Phase 1 ✓)
├── PROJECT_ARCHITECTURE.md     ← System blueprint (Phase 1 ✓)
│
├── js/
│   ├── utils.js                ← formatPKR(), shared helpers (Phase 2)
│   ├── auth.js                 ← Supabase Auth integration (Phase 2)
│   ├── main.js                 ← Landing page interactions (Phase 2)
│   ├── mode-switcher.js        ← Buyer/Seller mode context (Phase 2)
│   ├── listings.js             ← Public browse + search (Phase 3)
│   ├── listing-detail.js       ← Single listing page (Phase 3)
│   ├── buyer/
│   │   ├── dashboard.js        ← (Phase 4)
│   │   └── saved.js            ← (Phase 4)
│   ├── seller/
│   │   ├── dashboard.js        ← (Phase 5)
│   │   ├── listing-form.js     ← Create/edit + photo upload (Phase 5)
│   │   └── inquiries.js        ← (Phase 5)
│   └── admin/
│       ├── dashboard.js        ← (Phase 6)
│       └── moderation.js       ← (Phase 6)
│
├── assets/
│   ├── images/                 ← Photography assets
│   ├── icons/                  ← Custom SVG icons if needed
│   └── fonts/                  ← Self-hosted fonts if needed
│
└── supabase/
    └── schema.sql              ← Database schema + RLS policies (Phase 2)
```

---

*Design System maintained by the RoomRent product team. Update this document when any token or pattern changes.*
