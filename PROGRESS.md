# ASMÉ COUTURE — progress record

_Last updated: 11 Dec 2026 · Session 1_

Continue from this file in the next session. Nothing below "Not yet built" exists in code — no placeholder buttons were left for those features.

## ✅ Built and covered by automated tests
- **Database**: 31-table schema with FKs, CHECKs, indexes, generated search vectors, RLS lockdown; migrations runner; idempotent seed (Phase 3)
- **Auth**: register, login, logout, password reset by email, rate limiting, role-based access (customer / staff / admin) (Phase 4)
- **Cart & checkout**: server cart (guest + account, merged on login), stock validation, coupons, Dhaka/outside/express/pickup delivery, transactional order placement with oversell protection (Phase 6)
- **Payments**: COD; SSLCommerz (bKash/Nagad/Rocket/cards) with server-side validation, IPN, fail/cancel handling, auto-expiry, manual verification, refunds workflow (Phase 6)
- **Order lifecycle**: enforced transitions, stock restoration, loyalty points on delivery, returns, notifications, emails, guest tracking (Phase 5/7)
- **Admin**: dashboard analytics, orders (filters, CSV export, status, payment verification, invoice), products (CRUD, variants, stock, image/video upload & ordering), inventory (alerts, adjustments, history), design requests (quote + notify), appointments (Phase 7)
- **Customer**: dashboard, orders + tracking timeline + cancel/return, wishlist, saved addresses, design requests, appointments (Phase 4)
- **Storefront journeys**: shop filters/sort/pagination, product page, Buy now, Design Your Elegance with reference uploads, bridal consultation booking, mobile navigation (Phase 2)

## ✅ Built, checked manually / visually (not in automated suites)
- Cinematic homepage (WebGL silk hero, logo intro, 13 editorial sections), Interactive Fabric Studio, bridal salon page, collections index & collection pages, About (editable), Journal + articles, contact, size & blouse guide, policies, 404
- "Experience Every Detail" multi-angle viewer (drag between drape/border/pallu/weave views, zoom into weave, colour switching) — honest gallery, not fake 3D
- Smart search overlay, recently viewed, related products, reviews (submit + moderation), support inbox replies, coupons admin, categories/collections editor, journal editor, site-content editor (validated JSON blocks), newsletter + CSV export, audit log, customer management (roles, deactivate, points adjustments)
- SEO: metadata, Open Graph, Product JSON-LD, sitemap.xml, robots.txt, canonical URLs
- Brand: logo, favicon, palette/type system, shopping bag, saree box, thank-you card, printable invoice
- Accessibility basics: skip link, labelled controls, focus states, ARIA on dialogs/tabs, reduced-motion support

## ⏭ Not yet built (recommended order for next sessions)
1. **Bangla UI (i18n)** — schema/profile locale and Bangla names exist; UI strings are English only.
2. **Points redemption at checkout** and **birthday bonus** automation (points are earned and shown today).
3. **Gift cards** — table exists; purchase, email delivery and redemption flow not built.
4. **True 3D garment viewer** — add `model_url` (GLB) to products and a React Three Fiber viewer when real 3D scans exist; current viewer is the multi-angle gallery.
5. **Virtual Luxury Boutique** — immersive showroom page.
6. **Collection early-access** for Gold+ members (column `collections.early_access_tier` exists; not enforced yet).
7. Courier API integration (Pathao/Steadfast) and SMS notifications.
8. Homepage section ordering / banner scheduling in admin (copy is editable now; layout is fixed).
9. Instagram gallery (needs Instagram Graph API token) — hidden until configured.
10. Direct bKash Tokenized Checkout (optional; SSLCommerz already covers bKash).
11. ESLint config + CI workflow (GitHub Actions running typecheck, unit, integration and e2e).

## Known limitations
- All product/category imagery is generated sample artwork — replace with real photography.
- Seed product copy and "origin/style" fields are samples; review every claim before launch.
- Emails only send once Resend is configured; otherwise they're logged.
- SSLCommerz live round-trip not exercised (no credentials in this environment); verification logic is tested with mocked gateway responses.
