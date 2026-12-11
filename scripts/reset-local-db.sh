#!/usr/bin/env bash
# Drops and rebuilds the LOCAL development database. Never point this at production.
set -euo pipefail
source <(grep -E '^DATABASE_URL=' .env.local)
[[ "$DATABASE_URL" == *localhost* || "$DATABASE_URL" == *127.0.0.1* ]] || { echo "Refusing: DATABASE_URL is not local"; exit 1; }
PGOPTIONS="--client-min-messages=warning" psql "$DATABASE_URL" -q -c "drop schema public cascade; create schema public;"
npx tsx scripts/migrate.ts && npx tsx scripts/seed.ts
