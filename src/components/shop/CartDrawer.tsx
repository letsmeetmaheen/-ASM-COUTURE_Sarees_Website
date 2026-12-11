"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "./CartProvider";
import { bdt } from "@/lib/format";
import { IconClose, IconMinus, IconPlus } from "@/components/icons";

export function CartDrawer() {
  const { open, setOpen, lines, subtotal, setQty, pending, toast } = useCart();
  const path = usePathname();
  useEffect(() => { setOpen(false); }, [path, setOpen]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
  return (
    <>
      <AnimatePresence>
        {toast && (
          <motion.div role="status" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
            className="fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 bg-espresso px-6 py-3 text-sm text-ivory shadow-xl">{toast}</motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-[60] bg-espresso/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside role="dialog" aria-modal="true" aria-label="Shopping bag"
              className="fixed right-0 top-0 z-[70] flex h-full w-full max-w-[440px] flex-col bg-ivory shadow-2xl"
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.6 }}>
              <div className="flex items-center justify-between border-b border-beige px-6 py-5">
                <div><p className="eyebrow">Your selection</p><h2 className="text-2xl text-burgundy">Shopping Bag</h2></div>
                <button onClick={() => setOpen(false)} aria-label="Close bag" className="p-2"><IconClose /></button>
              </div>
              <div className={`flex-1 overflow-y-auto px-6 py-4 transition-opacity ${pending ? "opacity-60" : ""}`}>
                {lines.length === 0 ? (
                  <div className="py-20 text-center">
                    <p className="font-serif text-2xl text-burgundy">Your bag is empty</p>
                    <p className="mt-2 text-sm text-espresso-soft">Begin with something timeless.</p>
                    <Link href="/shop" onClick={() => setOpen(false)} className="btn-outline mt-8">Explore sarees</Link>
                  </div>
                ) : (
                  <ul className="divide-y divide-beige">
                    {lines.map((l, i) => (
                      <motion.li key={l.variant_id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="flex gap-4 py-5">
                        <Link href={`/product/${l.slug}`} onClick={() => setOpen(false)} className="h-28 w-[88px] shrink-0 overflow-hidden bg-beige">
                          {l.image_url && <img src={l.image_url} alt="" className="h-full w-full object-cover" />}
                        </Link>
                        <div className="flex flex-1 flex-col">
                          <Link href={`/product/${l.slug}`} onClick={() => setOpen(false)} className="font-serif text-lg leading-tight text-burgundy">{l.name}</Link>
                          <p className="mt-1 flex items-center gap-2 text-xs text-espresso-soft"><span className="h-3 w-3 rounded-full border border-beige-dark" style={{ background: l.color_hex }} />{l.color_name}</p>
                          {!l.available && <p className="mt-1 text-xs text-burgundy">No longer available</p>}
                          {l.available && l.stock < l.quantity && <p className="mt-1 text-xs text-burgundy">Only {l.stock} left</p>}
                          <div className="mt-auto flex items-center justify-between pt-2">
                            <div className="flex items-center border border-beige-dark">
                              <button aria-label="Decrease quantity" className="p-1.5" onClick={() => setQty(l.variant_id, l.quantity - 1)}><IconMinus width={14} /></button>
                              <span className="w-7 text-center text-sm">{l.quantity}</span>
                              <button aria-label="Increase quantity" className="p-1.5 disabled:opacity-30" disabled={l.quantity >= Math.min(10, l.stock)} onClick={() => setQty(l.variant_id, l.quantity + 1)}><IconPlus width={14} /></button>
                            </div>
                            <span className="text-sm">{bdt(l.unit_price * l.quantity)}</span>
                          </div>
                          <button onClick={() => setQty(l.variant_id, 0)} className="mt-2 self-start text-[11px] uppercase tracking-widest text-espresso-soft link-u">Remove</button>
                        </div>
                      </motion.li>
                    ))}
                  </ul>
                )}
              </div>
              {lines.length > 0 && (
                <div className="border-t border-beige bg-ivory-warm px-6 py-5">
                  <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-serif text-xl text-burgundy">{bdt(subtotal)}</span></div>
                  <p className="mt-1 text-xs text-espresso-soft">Delivery and offers calculated at checkout.</p>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <Link href="/cart" onClick={() => setOpen(false)} className="btn-outline px-3">View bag</Link>
                    <Link href="/checkout" onClick={() => setOpen(false)} className="btn-primary px-3">Checkout</Link>
                  </div>
                </div>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
