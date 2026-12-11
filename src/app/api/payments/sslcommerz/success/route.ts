import { NextResponse } from "next/server";
import { verifySslczPayment } from "@/server/payments/sslcommerz";

export async function POST(req: Request) {
  const form = await req.formData();
  const tranId = String(form.get("tran_id") ?? ""), valId = String(form.get("val_id") ?? "");
  const site = process.env.NEXT_PUBLIC_SITE_URL!;
  if (!tranId || !valId) return NextResponse.redirect(`${site}/checkout?payment=invalid`, 303);
  const r = await verifySslczPayment(tranId, valId, "redirect_success");
  if (r.orderId) return NextResponse.redirect(`${site}/checkout/complete/${r.orderId}${r.ok ? "" : "?verify=pending"}`, 303);
  return NextResponse.redirect(`${site}/checkout?payment=invalid`, 303);
}
