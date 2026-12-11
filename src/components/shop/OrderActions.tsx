"use client";
import { useState, useTransition } from "react";
import { cancelMyOrderAction, requestReturnAction } from "@/app/actions/account";
export function OrderActions({ orderId, canCancel, canReturn }: { orderId: string; canCancel: boolean; canReturn: boolean }) {
  const [msg, setMsg] = useState<string | null>(null); const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ error?: string; ok?: boolean }>) => start(async () => { const r = await fn(); setMsg(r.error ?? "Done."); });
  if (!canCancel && !canReturn) return null;
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      {canCancel && <button disabled={pending} onClick={() => confirm("Cancel this order?") && run(() => cancelMyOrderAction(orderId))} className="btn-outline">Cancel order</button>}
      {canReturn && <button disabled={pending} onClick={() => confirm("Request a return for this order?") && run(() => requestReturnAction(orderId))} className="btn-outline">Request return</button>}
      {msg && <p role="status" className="w-full text-sm">{msg}</p>}
    </div>
  );
}
