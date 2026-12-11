import { NextResponse } from "next/server";
import { expireStalePayments } from "@/server/payments/sslcommerz";

// Call every 15 min from Vercel Cron / Supabase pg_cron / any scheduler with header: Authorization: Bearer $CRON_SECRET
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ expired: await expireStalePayments() });
}
