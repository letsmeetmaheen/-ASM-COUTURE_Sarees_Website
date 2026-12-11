import "./env";
import postgres from "postgres";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const sql = postgres(process.env.DATABASE_URL!, { ssl: process.env.DATABASE_SSL === "require" ? "require" : undefined, prepare: false, onnotice: () => {} });

async function main() {
  await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
  const dir = join(process.cwd(), "supabase", "migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  const done = new Set((await sql`select name from schema_migrations`).map((r) => r.name as string));
  for (const f of files) {
    if (done.has(f)) continue;
    console.log("→ applying", f);
    await sql.begin(async (tx) => {
      await tx.unsafe(readFileSync(join(dir, f), "utf8"));
      await tx`insert into schema_migrations (name) values (${f})`;
    });
  }
  console.log("✓ migrations up to date");
  await sql.end();
}
main().catch(async (e) => { console.error(e); await sql.end(); process.exit(1); });
