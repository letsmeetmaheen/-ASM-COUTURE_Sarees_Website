import { getCurrentUser } from "@/server/auth";
import { sql } from "@/lib/db";

const esc = (v: unknown) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s; };
export async function GET(req: Request) {
  const u = await getCurrentUser();
  if (!u || u.role === "customer") return new Response("Forbidden", { status: 403 });
  const q = new URL(req.url).searchParams; const st = q.get("status") || null, pay = q.get("payment") || null;
  const rows = await sql`select order_number, created_at, full_name, phone, email, district, area, address_line, delivery_method, payment_method, payment_status, status, subtotal, discount, delivery_charge, total, coupon_code, courier, tracking_number
    from orders where (${st}::text is null or status = ${st}) and (${pay}::text is null or payment_status = ${pay}) order by created_at desc limit 5000`;
  const head = rows.columns.map((c) => c.name);
  const csv = [head.join(","), ...rows.map((r) => head.map((h) => esc((r as Record<string, unknown>)[h])).join(","))].join("\n");
  return new Response("﻿" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="asme-orders-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
