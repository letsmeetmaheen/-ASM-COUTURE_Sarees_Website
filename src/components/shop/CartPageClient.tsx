"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useCart } from "./CartProvider";
import type { CartLine } from "@/server/cart";
import { bdt } from "@/lib/format";
import { IconMinus, IconPlus } from "@/components/icons";

export function CartPageClient({ initial }: { initial: CartLine[] }) {
  const { lines: live, subtotal, setQty, refresh, pending } = useCart();
  useEffect(() => { refresh(); }, [refresh]);
  const lines = live.length || subtotal ? live : initial;
  const sub = lines.reduce((s, l) => s + l.unit_price * l.quantity, 0);
  const problems = lines.filter((l) => !l.available || l.stock < l.quantity);
  if (!lines.length) return <div className="py-20 text-center"><p className="font-serif text-3xl text-burgundy">Your bag is empty.</p><Link href="/shop" className="btn-primary mt-8">Explore sarees</Link></div>;
  return (
    <div className={`grid gap-12 lg:grid-cols-12 ${pending ? "opacity-70" : ""}`}>
      <ul className="divide-y divide-beige border-y border-beige lg:col-span-8">
        {lines.map((l) => (
          <li key={l.variant_id} className="flex gap-5 py-6">
            <Link href={`/product/${l.slug}`} className="w-28 shrink-0 sm:w-32">{l.image_url && <img src={l.image_url} alt="" className="aspect-[4/5] w-full object-cover" />}</Link>
            <div className="flex flex-1 flex-col">
              <div className="flex justify-between gap-4"><div><Link href={`/product/${l.slug}`} className="font-serif text-2xl text-burgundy">{l.name}</Link><p className="mt-1 flex items-center gap-2 text-sm text-espresso-soft"><span className="h-3 w-3 rounded-full" style={{ background: l.color_hex }} />{l.color_name} · {l.sku}</p></div><p>{bdt(l.unit_price * l.quantity)}</p></div>
              {!l.available ? <p className="mt-2 text-sm text-burgundy">No longer available — please remove.</p> : l.stock < l.quantity && <p className="mt-2 text-sm text-burgundy">Only {l.stock} available — please reduce the quantity.</p>}
              <div className="mt-auto flex items-center gap-6 pt-4">
                <div className="flex items-center border border-beige-dark"><button className="p-2" aria-label="Decrease" onClick={() => setQty(l.variant_id, l.quantity - 1)}><IconMinus width={14} /></button><span className="w-8 text-center">{l.quantity}</span><button className="p-2 disabled:opacity-30" aria-label="Increase" disabled={l.quantity >= Math.min(10, l.stock)} onClick={() => setQty(l.variant_id, l.quantity + 1)}><IconPlus width={14} /></button></div>
                <button onClick={() => setQty(l.variant_id, 0)} className="text-xs uppercase tracking-widest underline">Remove</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="h-fit bg-ivory-warm p-8 lg:col-span-4">
        <h2 className="font-serif text-2xl text-burgundy">Summary</h2>
        <div className="mt-6 flex justify-between"><span>Subtotal</span><span>{bdt(sub)}</span></div>
        <p className="mt-2 text-sm text-espresso-soft">Delivery, coupons and gift wrapping at checkout.</p>
        {problems.length > 0 ? <p className="mt-6 text-sm text-burgundy">Please fix the items marked above to continue.</p> : <Link href="/checkout" className="btn-primary mt-8 w-full">Proceed to checkout</Link>}
        <Link href="/shop" className="mt-4 block text-center text-xs uppercase tracking-widest underline">Continue shopping</Link>
      </aside>
    </div>
  );
}
