# ASMÉ COUTURE — The Art of Elegance.

A luxury saree e-commerce platform for a Bangladeshi fashion house: cinematic storefront, real
transactional backend, Bangladesh payments (COD + SSLCommerz for bKash / Nagad / Rocket / cards),
customer accounts with ASMÉ Privilege loyalty, custom-design requests, bridal consultations and a
full admin dashboard.

> **Status:** Session 1 complete — see [`PROGRESS.md`](PROGRESS.md) for what's built, what's tested and what's next.
> All catalogue imagery is **procedurally generated sample artwork** (labelled "ASMÉ · SAMPLE ARTWORK"). Replace it with real photography in Admin → Products → Images.

---

## Quick start (local)

Requirements: Node 20.9+, PostgreSQL 15+ (or a Supabase project).

```bash
npm install
cp .env.example .env.local          # then edit DATABASE_URL, SESSION_SECRET, SEED_ADMIN_*
npm run db:migrate                  # creates all tables, indexes, constraints, RLS lockdown
npm run db:seed                     # 10 weaves, 7 collections, 20 sample sarees, coupons, settings, admin user
npm run dev                         # http://localhost:3000
```

Sign in at `/account/login` with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` → you land in `/admin`.
**Change the admin password immediately** (Account → Profile & security).

Sample coupons: `WELCOME10` (10% off ≥ ৳5,000, max ৳3,000, once per customer), `FREEDELIVERY` (≥ ৳15,000).

## Documentation

| Doc | What's inside |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack and why, data model, security model, key flows |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Supabase + Vercel step by step, storage bucket, cron, domain, go-live checklist |
| [docs/PAYMENTS.md](docs/PAYMENTS.md) | SSLCommerz sandbox → live, IPN, verification rules, refunds |
| [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md) | Day-to-day operations for the shop team |
| [docs/TESTING.md](docs/TESTING.md) | Unit, integration and browser test suites, and what they prove |
| [docs/BACKUP.md](docs/BACKUP.md) | Backup and recovery |
| [docs/BRAND.md](docs/BRAND.md) | Identity system: palette, type, logo, packaging |

## Scripts

| Command | |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run typecheck` | TypeScript strict check |
| `npm run db:migrate` | Apply pending SQL migrations in `supabase/migrations` |
| `npm run db:seed` | Idempotent seed (safe to re-run) |
| `npm run db:reset` | **Local only** — drop & rebuild the dev database |
| `npm run art` | Regenerate placeholder textile artwork |
| `npm test` | Pricing unit tests |
| `npm run test:integration` | Checkout / inventory / payment tests against a **local** Postgres |
| `npm run test:e2e` | Playwright browser journeys against a running app |

## Services that need separate accounts

| Service | Needed for | Cost |
|---|---|---|
| **Supabase** | Postgres database + file storage | Free tier to start; Pro ~US$25/mo recommended for daily backups |
| **SSLCommerz** | bKash, Nagad, Rocket, cards | Merchant account (trade licence etc.); per-transaction fee |
| **Vercel** (or any Node host) | Hosting | Free/Pro |
| **Resend** (optional) | Order, reset and quotation emails | Free tier; without it emails are only logged |
| Courier (Pathao/Steadfast/RedX) | Delivery | Tracking numbers are entered manually for now |
