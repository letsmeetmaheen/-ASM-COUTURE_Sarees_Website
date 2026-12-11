"use client";
import { useActionState, useEffect, useState, useTransition } from "react";
import { placeOrderAction, quoteAction } from "@/app/actions/checkout";
import type { CartLine } from "@/server/cart";
import type { Quote } from "@/lib/pricing";
import { bdt, BD_DISTRICTS } from "@/lib/format";
import { Field, FormMessage, Submit } from "./FormBits";

type Addr = { id: string; label: string; full_name: string; phone: string; district: string; area: string; address_line: string };
const PAY = [
  { v: "cod", label: "Cash on Delivery", note: "Pay in cash when your saree arrives." },
  { v: "sslcommerz", label: "bKash · Nagad · Rocket · Card", note: "Secure payment via SSLCommerz. Your order is confirmed once the payment is verified." },
];

export function CheckoutForm({ lines, user, addresses, onlineEnabled, delivery }: { lines: CartLine[]; user: { name: string; email: string; phone: string | null } | null; addresses: Addr[]; onlineEnabled: boolean; delivery: { pickup_available: boolean; express_inside_dhaka: number } }) {
  const [state, action] = useActionState(placeOrderAction, undefined);
  const def = addresses[0];
  const [f, setF] = useState({ full_name: def?.full_name ?? user?.name ?? "", phone: def?.phone ?? user?.phone ?? "", email: user?.email ?? "", district: def?.district ?? "Dhaka", area: def?.area ?? "", address_line: def?.address_line ?? "" });
  const [method, setMethod] = useState<"standard" | "express" | "pickup">("standard");
  const [pay, setPay] = useState("cod");
  const [coupon, setCoupon] = useState(""); const [applied, setApplied] = useState("");
  const [q, setQ] = useState<Quote | null>(null);
  const [, start] = useTransition();
  useEffect(() => { start(async () => setQ(await quoteAction({ district: f.district, method, coupon_code: applied || undefined, email: f.email || undefined }))); }, [f.district, method, applied, f.email]);
  const fe = state?.fieldErrors ?? {};
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const blocked = !!q?.deliveryError || lines.some((l) => !l.available || l.stock < l.quantity);

  return (
    <form action={action} className="grid gap-12 lg:grid-cols-12">
      <div className="space-y-10 lg:col-span-7">
        <section aria-labelledby="c-contact"><h2 id="c-contact" className="mb-5 font-serif text-2xl text-burgundy">1 · Contact & delivery address</h2>
          {addresses.length > 0 && (
            <div className="mb-6 flex flex-wrap gap-2">{addresses.map((a) => <button type="button" key={a.id} onClick={() => setF({ ...f, full_name: a.full_name, phone: a.phone, district: a.district, area: a.area, address_line: a.address_line })} className="border border-beige-dark px-4 py-2 text-left text-xs hover:border-gold"><b>{a.label}</b><br />{a.area}, {a.district}</button>)}</div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" name="full_name" state={state} value={f.full_name} onChange={set("full_name")} required autoComplete="name" />
            <Field label="Mobile number" name="phone" state={state} value={f.phone} onChange={set("phone")} required inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" />
            <Field label="Email" name="email" type="email" state={state} value={f.email} onChange={set("email")} required autoComplete="email" className="sm:col-span-2" />
            <div><label htmlFor="district" className="label">District</label><select id="district" name="district" value={f.district} onChange={set("district")} className="input">{BD_DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>{fe.district && <p className="field-error">{fe.district}</p>}</div>
            <Field label="Area / Thana" name="area" state={state} value={f.area} onChange={set("area")} required placeholder="e.g. Gulshan 2" />
            <Field label="Full address" name="address_line" state={state} value={f.address_line} onChange={set("address_line")} required className="sm:col-span-2" placeholder="House, road, block, landmark" autoComplete="street-address" />
          </div>
          {user && <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" name="save_address" className="accent-burgundy" defaultChecked={!addresses.length} />Save this address to my account</label>}
        </section>

        <section aria-labelledby="c-del"><h2 id="c-del" className="mb-5 font-serif text-2xl text-burgundy">2 · Delivery method</h2>
          <div className="space-y-3">
            {([["standard", "Standard courier", "2–3 days inside Dhaka · 3–5 days elsewhere"], ["express", `Express (Dhaka only) · ${bdt(delivery.express_inside_dhaka)}`, "Next working day inside Dhaka city"], ...(delivery.pickup_available ? [["pickup", "Boutique pickup · Free", "Collect from our Dhaka boutique; we'll call when it's ready"]] : [])] as [string, string, string][]).map(([v, l, d]) => (
              <label key={v} className={`flex cursor-pointer items-start gap-3 border p-4 transition ${method === v ? "border-burgundy bg-white" : "border-beige-dark"}`}>
                <input type="radio" name="delivery_method" value={v} checked={method === v} onChange={() => setMethod(v as typeof method)} className="mt-1 accent-burgundy" /><span><span className="block">{l}</span><span className="text-sm text-espresso-soft">{d}</span></span>
              </label>
            ))}
          </div>
          {q?.deliveryError && <p className="field-error mt-2">{q.deliveryError}</p>}
        </section>

        <section aria-labelledby="c-pay"><h2 id="c-pay" className="mb-5 font-serif text-2xl text-burgundy">3 · Payment</h2>
          <div className="space-y-3">
            {PAY.map((p) => {
              const disabled = p.v === "sslcommerz" && !onlineEnabled;
              return (
                <label key={p.v} className={`flex items-start gap-3 border p-4 transition ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"} ${pay === p.v ? "border-burgundy bg-white" : "border-beige-dark"}`}>
                  <input type="radio" name="payment_method" value={p.v} checked={pay === p.v} disabled={disabled} onChange={() => setPay(p.v)} className="mt-1 accent-burgundy" />
                  <span><span className="block">{p.label}</span><span className="text-sm text-espresso-soft">{disabled ? "Online payment is not available yet." : p.note}</span></span>
                </label>
              );
            })}
          </div>
        </section>
        <div><label htmlFor="notes" className="label">Order notes (optional)</label><textarea id="notes" name="notes" rows={3} maxLength={500} className="input" placeholder="Gift message, delivery time preference…" /></div>
      </div>

      <aside className="h-fit bg-ivory-warm p-8 lg:sticky lg:top-28 lg:col-span-5">
        <h2 className="font-serif text-2xl text-burgundy">Order summary</h2>
        <ul className="mt-6 space-y-4">
          {lines.map((l) => (
            <li key={l.variant_id} className="flex gap-4"><div className="relative w-16 shrink-0">{l.image_url && <img src={l.image_url} alt="" className="aspect-[4/5] w-full object-cover" />}<span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-burgundy text-[10px] text-ivory">{l.quantity}</span></div>
              <div className="flex-1 text-sm"><p className="font-serif text-lg text-burgundy">{l.name}</p><p className="text-espresso-soft">{l.color_name}</p>{l.stock < l.quantity && <p className="text-burgundy">Only {l.stock} available</p>}</div><p className="text-sm">{bdt(l.unit_price * l.quantity)}</p></li>
          ))}
        </ul>
        <div className="mt-6 flex gap-2">
          <label htmlFor="coupon" className="sr-only">Coupon code</label>
          <input id="coupon" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="Coupon code" className="input py-2.5" />
          <button type="button" onClick={() => setApplied(coupon.trim())} className="border border-burgundy px-4 text-xs uppercase tracking-widest text-burgundy">Apply</button>
        </div>
        <input type="hidden" name="coupon_code" value={q?.couponError ? "" : applied} />
        {applied && q?.couponError && <p className="field-error">{q.couponError}</p>}
        {applied && q && !q.couponError && <p className="mt-1 text-sm text-gold-deep">Code {applied} applied.</p>}
        <dl className="mt-6 space-y-2 border-t border-beige-dark pt-6 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{bdt(q?.subtotal ?? lines.reduce((s, l) => s + l.unit_price * l.quantity, 0))}</dd></div>
          {!!q?.discount && <div className="flex justify-between text-gold-deep"><dt>Discount</dt><dd>−{bdt(q.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Delivery</dt><dd>{q ? (q.delivery === 0 ? "Free" : bdt(q.delivery)) : "—"}</dd></div>
          <div className="flex justify-between border-t border-beige-dark pt-4 font-serif text-2xl text-burgundy"><dt>Total</dt><dd>{q ? bdt(q.total) : "—"}</dd></div>
        </dl>
        <div className="mt-6"><FormMessage state={state} /></div>
        {Object.keys(fe).length > 0 && <p role="alert" className="mt-3 text-sm text-burgundy">Please check the highlighted fields.</p>}
        <Submit className="btn-primary mt-6 w-full" pendingText="Placing your order…">{blocked ? "Please review your order" : pay === "cod" ? "Place order" : "Continue to secure payment"}</Submit>
        <p className="mt-4 text-center text-xs text-espresso-soft">Prices, stock and offers are confirmed by our server when you place the order.</p>
      </aside>
    </form>
  );
}
