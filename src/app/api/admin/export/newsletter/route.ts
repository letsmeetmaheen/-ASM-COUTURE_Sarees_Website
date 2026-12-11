import { getCurrentUser } from "@/server/auth";
import { sql } from "@/lib/db";
export async function GET() {
  const u = await getCurrentUser();
  if (!u || u.role !== "admin") return new Response("Forbidden", { status: 403 });
  const rows = await sql`select email, locale, created_at from newsletter_subscribers where status = 'subscribed' order by created_at`;
  const csv = ["email,locale,subscribed_at", ...rows.map((r) => `${String(r.email).replace(/^([=+\-@])/, "'$1")},${r.locale},${new Date(r.created_at).toISOString()}`)].join("\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv", "Content-Disposition": "attachment; filename=asme-newsletter.csv" } });
}
