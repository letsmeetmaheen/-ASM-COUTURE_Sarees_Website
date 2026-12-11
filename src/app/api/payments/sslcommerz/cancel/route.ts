import { NextResponse } from "next/server";
import { failSslczPayment } from "@/server/payments/sslcommerz";

export async function POST(req: Request) {
  const form = await req.formData();
  const tranId = String(form.get("tran_id") ?? "");
  const orderId = tranId ? await failSslczPayment(tranId, "redirect_cancel", { status: form.get("status"), error: form.get("error") }) : null;
  const site = process.env.NEXT_PUBLIC_SITE_URL!;
  return NextResponse.redirect(orderId ? `${site}/checkout/complete/${orderId}` : `${site}/cart`, 303);
}
