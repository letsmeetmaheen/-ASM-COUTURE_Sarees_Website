import "server-only";
import postgres from "postgres";

declare global {
  // eslint-disable-next-line no-var
  var __asmeSql: postgres.Sql | undefined;
}

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return postgres(url, {
    ssl: process.env.DATABASE_SSL === "require" ? "require" : undefined,
    max: process.env.NODE_ENV === "production" ? 5 : 10,
    prepare: false, // required for Supabase transaction pooler (pgbouncer)
    idle_timeout: 20,
    types: { numeric: { to: 1700, from: [1700], serialize: (v: unknown) => String(v), parse: (v: string) => Number(v) } },
  });
}

export const sql: postgres.Sql = globalThis.__asmeSql ?? create();
if (process.env.NODE_ENV !== "production") globalThis.__asmeSql = sql;
