"use client";
import { useActionState } from "react";
import { trackOrderAction } from "@/app/actions/forms";
import { Field, FormMessage, Submit } from "./FormBits";
import { bdt, dateTimeFmt, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/format";

export function TrackForm() {
  const [state, action] = useActionState(trackOrderAction, undefined);
  const o = state?.order;
  return (
    <>
      <form action={action} className="space-y-4">
        <Field label="Order number" name="order_number" placeholder="AC10001" required />
        <Field label="Phone used at checkout" name="phone" placeholder="01XXXXXXXXX" required inputMode="tel" />
        {!o && <FormMessage state={state} />}
        <Submit>Track</Submit>
      </form>
      {o && (
        <div className="mt-10 border border-beige p-6">
          <p className="font-serif text-2xl text-burgundy">{o.order_number}</p>
          <p className="text-sm text-espresso-soft">{ORDER_STATUS_LABEL[o.status]} · {PAYMENT_STATUS_LABEL[o.payment_status]} · {bdt(o.total)}</p>
          {o.tracking_number && <p className="mt-2 text-sm">Courier: {o.courier} · Tracking {o.tracking_number}</p>}
          <ol className="mt-6 space-y-4 border-l border-gold pl-6">{o.history.map((h: any, i: number) => <li key={i}><p className="text-sm">{ORDER_STATUS_LABEL[h.status] ?? h.status}</p><p className="text-xs text-espresso-soft">{dateTimeFmt(h.created_at)}{h.note ? ` · ${h.note}` : ""}</p></li>)}</ol>
        </div>
      )}
    </>
  );
}
