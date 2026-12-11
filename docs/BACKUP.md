# Backup & recovery

## What to protect
1. **Postgres** — everything: orders, customers, products, settings, audit log.
2. **Storage bucket `media`** — product photos, videos, customer reference images.
3. **Environment variables** — keep an encrypted copy (password manager) of all production secrets.

## Database
- **Supabase Pro** includes daily backups (7-day retention) and optional Point-in-Time Recovery. Strongly recommended once you take real orders.
- Independent weekly dump (keep off-platform, e.g. encrypted in Google Drive / S3):
  ```bash
  pg_dump "$DIRECT_DATABASE_URL" --format=custom --no-owner --file=asme-$(date +%F).dump
  ```
- Restore into a new/empty database:
  ```bash
  pg_restore --no-owner --dbname="$TARGET_DATABASE_URL" asme-2026-12-11.dump
  ```
- Test a restore every quarter into a scratch Supabase project and open the admin to confirm.

## Storage
Sync the bucket periodically with the Supabase CLI or any S3-compatible tool (Supabase Storage exposes an S3 endpoint): `rclone sync supabase:media ./backup/media`.
For VPS deployments with `ALLOW_LOCAL_UPLOADS=true`, back up `UPLOAD_DIR` with the database dump.

## Incident steps
1. Put the site in maintenance (Vercel: redeploy a previous build or enable password protection).
2. Restore the database to a new project; point `DATABASE_URL` at it; redeploy.
3. Reconcile online payments for the gap using the SSLCommerz merchant panel (each order's `tran_id` starts with its order number).
4. Review `/admin/audit` for unexpected admin activity; rotate `SESSION_SECRET` (logs everyone out) and service keys if compromise is suspected.
