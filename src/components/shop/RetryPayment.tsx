"use client";
import { useState } from "react";
import { retryPaymentAction } from "@/app/actions/checkout";
export function RetryPayment({ orderId }: { orderId: string }) {
  const [err, setErr] = useState<string | null>(null);
  return (<div className="mt-4"><button className="btn-primary" onClick={async () => { const r = await retryPaymentAction(orderId); if (r && "error" in r) setErr(r.error); }}>Complete payment</button>{err && <p className="field-error">{err}</p>}</div>);
}
