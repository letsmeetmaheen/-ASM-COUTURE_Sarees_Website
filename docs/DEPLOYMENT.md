# Deployment (Supabase + Vercel)

## 1. Supabase project
1. Create a project at supabase.com (region: **Singapore** — closest to Bangladesh).
2. **Project Settings → Database → Connection string:**
   - *Session pooler / direct* URI (port 5432) — use for migrations.
   - *Transaction pooler* URI (port 6543) — use as `DATABASE_URL` in production.
3. Run migrations and seed from your machine:
   ```bash
   DATABASE_URL="postgres://…:5432/postgres" DATABASE_SSL=require npm run db:migrate
   DATABASE_URL="postgres://…:5432/postgres" DATABASE_SSL=require SEED_ADMIN_EMAIL=you@brand.com SEED_ADMIN_PASSWORD='long-unique-pass' npm run db:seed
   ```
   (Extensions `citext`, `pg_trgm`, `pgcrypto` are available on Supabase by default.)
4. **Storage → New bucket** named `media`, **Public bucket: on**. Or in the SQL editor:
   ```sql
   insert into storage.buckets (id, name, public) values ('media', 'media', true);
   ```
   Uploads are written server-side with the service-role key; no storage policies are needed for public reads.
5. Copy **Project URL** → `NEXT_PUBLIC_SUPABASE_URL` and **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` (server only — never expose).

## 2. Vercel
1. Import the repository. Framework: Next.js. Node 20+.
2. Environment variables (Production + Preview):
   | Var | Value |
   |---|---|
   | `NEXT_PUBLIC_SITE_URL` | `https://asmecouture.com` (no trailing slash) |
   | `DATABASE_URL` | Transaction-pooler URI (6543) |
   | `DATABASE_SSL` | `require` |
   | `SESSION_SECRET` | `openssl rand -base64 48` |
   | `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET=media` | from step 1 |
   | `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_SANDBOX` | see PAYMENTS.md |
   | `RESEND_API_KEY`, `EMAIL_FROM` | optional, for real emails |
   | `NEXT_PUBLIC_WHATSAPP_NUMBER` | e.g. `8801XXXXXXXXX` |
   | `CRON_SECRET` | random string |
   Do **not** set `SEED_ADMIN_*` in production.
3. **Cron** — add `vercel.json`:
   ```json
   { "crons": [{ "path": "/api/cron/expire-payments", "schedule": "*/15 * * * *" }] }
   ```
   Vercel sends `Authorization: Bearer $CRON_SECRET` automatically when `CRON_SECRET` is set.
4. Deploy, add your domain, then set `NEXT_PUBLIC_SITE_URL` to it and redeploy.

## 3. Email (Resend)
Verify your domain in Resend, set `RESEND_API_KEY` and `EMAIL_FROM="ASMÉ COUTURE <orders@yourdomain>"`. Without it, emails (order confirmations, password resets, quotations) are printed to server logs only — **password reset won't work for customers until this is configured.**

## Alternative: single VPS
`npm ci && npm run build && npm start` behind Nginx/Caddy with TLS. You may use local uploads with `ALLOW_LOCAL_UPLOADS=true` and a persistent `UPLOAD_DIR` (back it up!). Use a systemd timer or cron to call the expire-payments endpoint.

## Go-live checklist
- [ ] Admin password changed; seed admin email is a real mailbox
- [ ] Sample products archived/replaced; real photography uploaded
- [ ] Contact, address, hours, WhatsApp, social links set (Admin → Site content)
- [ ] Delivery charges and return policy confirmed
- [ ] About copy reviewed — no claims you can't document
- [ ] SSLCommerz **live** credentials, `SSLCOMMERZ_SANDBOX=false`, IPN URL registered, one real low-value payment tested and refunded
- [ ] Resend domain verified; test password reset
- [ ] Supabase Pro (daily backups) or your own backup job — see BACKUP.md
- [ ] `https://yourdomain/sitemap.xml` submitted to Google Search Console
