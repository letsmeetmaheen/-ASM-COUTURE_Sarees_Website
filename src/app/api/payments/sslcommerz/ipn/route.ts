import { NextResponse } from "next/server";
import { verifySslczPayment } from "@/server/payments/sslcommerz";

// Instant Payment Notification — configure this URL in the SSLCommerz merchant panel.
export async function POST(req: Request) {
  const form = await req.formData();
  const tranId = String(form.get("tran_id") ?? ""), valId = String(form.get("val_id") ?? "");
  if (!tranId || !valId) return NextResponse.json({ ok: false }, { status: 400 });
  const r = await verifySslczPayment(tranId, valId, "ipn");
  return NextResponse.json({ ok: r.ok });
}
