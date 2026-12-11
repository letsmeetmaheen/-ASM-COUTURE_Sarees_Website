# Architecture

## Stack and why

| Layer | Choice | Why |
|---|---|---|
| App | **Next.js 15 (App Router) + React 19 + TypeScript (strict)** | Server Components render catalogue pages from the database with no client data-fetching; Server Actions give typed, CSRF-protected mutations without hand-written API plumbing; one deployable. |
| Styling | **Tailwind CSS 3** with brand tokens | Consistent design system (`tailwind.config.ts`), tiny CSS output. |
| Motion | **Framer Motion** + a hand-written **WebGL silk shader** | Framer for reveals, drawers and page choreography. The hero "silk" is a ~2 KB fragment shader instead of Three.js (≈600 KB) — same effect, far faster on mid-range Android phones common in Bangladesh. Pauses offscreen; static frame under `prefers-reduced-motion`; gradient fallback without WebGL. |
| Database | **PostgreSQL on Supabase**, accessed with **postgres.js** | Real relational integrity (FKs, CHECKs, unique constraints, row locks). postgres.js uses tagged templates, so every value is parameterised. `prepare: false` keeps it compatible with Supabase's transaction pooler. |
| Auth | **In-app sessions** (bcrypt cost 12, random 256-bit tokens, HMAC-hashed in DB, httpOnly SameSite=Lax cookies) | Chosen over Supabase Auth for this build so the entire auth flow could be run and tested end-to-end without external services, and so roles, sessions and carts live in one transactional database. Swapping to Supabase Auth later is isolated to `src/server/auth.ts`. |
| Storage | **Supabase Storage** (public `media` bucket) with a local-disk fallback | Uploads validated by magic bytes, renamed randomly, size-capped. |
| Payments | **SSLCommerz v4** | One integration covers bKash, Nagad, Rocket, Upay, cards and net banking in Bangladesh. |

## Data model (31 tables)

`supabase/migrations/0001_init.sql` is the source of truth. Highlights:

- **Identity:** `roles`, `users`, `profiles`, `sessions`, `password_reset_tokens`, `addresses`
- **Catalogue:** `categories` (weaves), `collections` (+ `product_collections`), `products` (generated `search_vector`, trigram index), `product_variants` (per-colour SKU, price override, **`stock CHECK (stock >= 0)`**, generated `color_family`), `product_images`, `inventory_movements`
- **Commerce:** `carts` (user or hashed guest token), `cart_items`, `wishlists`, `coupons`, `coupon_redemptions`, `gift_cards` (schema ready), `orders` (**`CHECK total = subtotal − discount + delivery − gift_card`**), `order_items` (price snapshot), `order_status_history`, `payments`, `payment_transactions` (gateway log), `refunds`
- **Relationship:** `loyalty_transactions`, `reviews` (moderated), `custom_orders`, `appointments`, `newsletter_subscribers`, `notifications`, `support_messages`
- **Content & ops:** `blog_posts`, `store_settings` (JSON blocks: hero, delivery, loyalty…), `audit_logs`, `rate_limits`

## Security model

- **The browser is never trusted for money.** Checkout re-reads prices from the DB, locks variant rows (`SELECT … FOR UPDATE`), validates stock and the coupon, computes totals with the same pure function the UI previews with (`src/lib/pricing.ts`), and decrements stock with a guarded `UPDATE … WHERE stock >= qty` — all in one transaction. A CHECK constraint makes negative stock impossible even if code regressed.
- **Payment status changes only after server-side validation** with SSLCommerz's Validation API: status `VALID/VALIDATED`, matching `tran_id`, exact amount, BDT currency. Risky (`risk_level = 1`) payments are held for review. Visiting the success page does nothing by itself. See [PAYMENTS.md](PAYMENTS.md).
- **Supabase Data API locked down:** RLS is enabled on every table with no policies and privileges revoked from `anon`/`authenticated`, so the public anon key can't read anything. The app connects server-side only.
- **AuthZ:** middleware gates `/admin` and `/account` by cookie; every page and Server Action re-checks the session and role in the database (`requireUser`/`requireStaff`/`requireAdmin`). Staff can run operations; only admins edit products, prices, coupons, content and roles.
- **Abuse controls:** DB-backed rate limits on login (per IP and per email), registration, password reset, checkout, contact, design requests, appointments, newsletter and order tracking. Login runs bcrypt even for unknown emails (no user enumeration via timing); reset responses are identical whether or not the email exists.
- **Sessions:** raw tokens never stored; reset invalidates all sessions; deactivating a user deletes their sessions.
- **Uploads:** type detected from file bytes (JPEG/PNG/WebP/AVIF, MP4/WebM), 8 MB / 50 MB caps, random names, path-safe local serving.
- **Headers:** X-Frame-Options DENY, nosniff, strict referrer, permissions policy; `poweredByHeader` off. CSV exports neutralise formula injection.
- **Audit log** for every admin mutation (`/admin/audit`).
- **Secrets** only in env vars; nothing secret is imported into client components (`server-only` guards).

## Key flows

**Order lifecycle:** `pending → confirmed → processing → shipped → delivered → (return_requested → returned)`; `cancelled` from pending/confirmed/processing. Transitions are enforced server-side. Cancelling restores stock exactly once (`stock_restored` flag) and releases the coupon. Delivering a COD order marks it paid and awards loyalty points; returning reverses points and opens a refund record.

**Online payment:** order placed (stock reserved, payment `pending`) → redirect to SSLCommerz → success/IPN → server validation → `paid` + `confirmed` + confirmation email. Fail/cancel → order cancelled, stock released. Abandoned payments auto-expire after 90 min (`/api/cron/expire-payments`, also run when an admin opens the dashboard).

**Loyalty (ASMÉ Privilege):** points = ৳ spent (excl. delivery) ÷ 100 × tier multiplier, awarded on delivery. Tier from lifetime spend. All thresholds editable in Admin → Site content → loyalty.
