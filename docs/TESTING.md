# Testing

| Suite | Command | Proves |
|---|---|---|
| Unit (7) | `npm test` | Pricing: inside/outside Dhaka delivery, free-delivery threshold, express restrictions, percent coupon caps, min order / expiry / per-customer / member-tier rules, free-delivery coupons, tier and points maths. |
| Integration (8) | `npm run test:integration` | Against a **real local Postgres**: DB-sourced pricing and inventory movements; **6 concurrent checkouts for 1 remaining saree → exactly 1 succeeds**; server-side coupon + per-customer limit; cancellation restores stock exactly once; COD delivery → paid + loyalty points; illegal status transitions rejected; SSLCommerz marks paid only on a fully matching validation (wrong amount and forged `val_id` rejected), idempotency, risky transactions held, failed payments release stock. Refuses to run against non-local DBs unless `ALLOW_INTEGRATION_DB=1`. |
| End-to-end (8) | `npm run test:e2e` | Real browser against the built app: guest filter → bag → checkout with coupon (exact totals) → order tracking; registration → wishlist → Buy now → saved address → account orders; design request with image upload; bridal appointment; admin order lifecycle to delivered + paid + invoice; admin responds to design request; admin creates product, variant with stock, uploads image, publishes, sees it live; non-admin blocked from /admin; forged payment callback rejected; password reset via emailed link; mobile menu, filters and add-to-bag. |

## Running everything locally
```bash
npm run db:reset                     # fresh seeded local DB
npm test && npm run test:integration
npm run db:reset && npm run build
npm start > /tmp/server.log 2>&1 &   # with ALLOW_LOCAL_UPLOADS=true in .env.local for upload tests
E2E_SERVER_LOG=/tmp/server.log npm run test:e2e
```
`E2E_SERVER_LOG` lets the reset test read the dev-mode email from the server log (without it, that test is skipped). If Playwright's bundled Chromium isn't installed, run `npx playwright install chromium` or set `PW_CHROMIUM=/path/to/chrome`.

## Not covered by automated tests (verify manually before launch)
- A real SSLCommerz sandbox round-trip (needs credentials and a public URL) — the verification logic itself is covered with mocked gateway responses.
- Real email delivery via Resend.
- Supabase Storage uploads (local-disk storage was used in tests; the Supabase path is a single REST call).
- Visual QA on physical iOS/Android devices.
