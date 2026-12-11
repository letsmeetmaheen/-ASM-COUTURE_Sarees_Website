"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";
import { toggleWishlistAction } from "@/app/actions/cart";
import { bdt } from "@/lib/format";
import { IconHeart, IconShare, IconZoom, IconMinus, IconPlus } from "@/components/icons";

type Variant = { id: string; sku: string; color_name: string; color_hex: string; price: number; stock: number; low_stock_threshold: number };
type Img = { id: string; variant_id: string | null; url: string; alt: string; kind: string };
const KIND_LABEL: Record<string, string> = { drape: "Drape", body: "Body", border: "Border", pallu: "Pallu", detail: "Weave", blouse: "Blouse", model: "Styled" };

export function ProductExperience({ product, variants, images, wished, header }: { header?: React.ReactNode; product: { id: string; name: string; slug: string; compare_at_price: number | null; video_url: string | null }; variants: Variant[]; images: Img[]; wished: boolean }) {
  const first = variants.find((v) => v.stock > 0) ?? variants[0];
  const [vid, setVid] = useState(first?.id);
  const v = variants.find((x) => x.id === vid) ?? first;
  const imgs = images.filter((i) => i.variant_id === v?.id || i.variant_id === null);
  const views = imgs.length ? imgs : images;
  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const [qty, setQty] = useState(1);
  const [saved, setSaved] = useState(wished);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const drag = useRef<{ x: number; i: number } | null>(null);
  const { add } = useCart();
  const router = useRouter();
  useEffect(() => { setIdx(0); setQty(1); }, [vid]);
  useEffect(() => {
    try { const k = "asme-recent"; const arr: string[] = JSON.parse(localStorage.getItem(k) ?? "[]"); localStorage.setItem(k, JSON.stringify([product.id, ...arr.filter((x) => x !== product.id)].slice(0, 12))); } catch {}
  }, [product.id]);

  const go = (n: number) => setIdx((n + views.length) % views.length);
  const soldOut = !v || v.stock <= 0;
  const low = !soldOut && v.stock <= v.low_stock_threshold;

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
      <section id="viewer" aria-label="Experience every detail" className="lg:col-span-7">
        <div className="flex gap-4">
          <div className="no-scrollbar hidden max-h-[80vh] w-20 shrink-0 flex-col gap-3 overflow-y-auto sm:flex" role="tablist" aria-label="Views">
            {views.map((im, i) => (
              <button key={im.id} role="tab" aria-selected={i === idx} onClick={() => setIdx(i)} className={`relative border transition ${i === idx ? "border-burgundy" : "border-transparent opacity-70 hover:opacity-100"}`}>
                <img src={im.url} alt="" className="aspect-[4/5] w-full object-cover" /><span className="absolute inset-x-0 bottom-0 bg-ivory/85 py-0.5 text-center text-[9px] uppercase tracking-widest">{KIND_LABEL[im.kind] ?? im.kind}</span>
              </button>
            ))}
          </div>
          <div className="relative flex-1">
            <div className={`relative aspect-[4/5] touch-pan-y select-none overflow-hidden bg-beige ${zoom ? "cursor-zoom-out" : "cursor-grab active:cursor-grabbing"}`}
              onPointerDown={(e) => { if (!zoom) drag.current = { x: e.clientX, i: idx }; }}
              onPointerMove={(e) => {
                if (zoom) { const r = e.currentTarget.getBoundingClientRect(); setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); return; }
                if (drag.current) { const dx = e.clientX - drag.current.x; const step = Math.round(dx / -90); if (step !== 0) { go(drag.current.i + step); } }
              }}
              onPointerUp={(e) => { if (drag.current && Math.abs(e.clientX - drag.current.x) < 5) { const r = e.currentTarget.getBoundingClientRect(); setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); setZoom(true); } else if (zoom) setZoom(false); drag.current = null; }}
              onPointerLeave={() => { drag.current = null; }}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.img key={views[idx]?.url} src={views[idx]?.url} alt={views[idx]?.alt} draggable={false}
                  initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: zoom ? 2.6 : 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: zoom ? 0.4 : 0.7, ease: [0.22, 1, 0.36, 1] }} style={{ transformOrigin: origin }}
                  className="absolute inset-0 h-full w-full object-cover" />
              </AnimatePresence>
              <div className="pointer-events-none absolute left-4 top-4 bg-ivory/85 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-burgundy">{KIND_LABEL[views[idx]?.kind] ?? ""} · {idx + 1}/{views.length}</div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button onClick={() => go(idx - 1)} className="border border-beige-dark px-3 py-2 text-xs" aria-label="Previous view">←</button>
                <button onClick={() => go(idx + 1)} className="border border-beige-dark px-3 py-2 text-xs" aria-label="Next view">→</button>
                <button onClick={() => setZoom((z) => !z)} aria-pressed={zoom} className="flex items-center gap-1.5 border border-beige-dark px-3 py-2 text-xs"><IconZoom width={14} />{zoom ? "Exit zoom" : "Zoom"}</button>
              </div>
              <p className="hidden text-[11px] text-espresso-soft sm:block">Drag to move between views · click to zoom into the weave</p>
            </div>
            {product.video_url && <video src={product.video_url} controls playsInline preload="none" className="mt-6 w-full" aria-label={`${product.name} video`} />}
          </div>
        </div>
      </section>

      <section className="lg:col-span-5" aria-label="Purchase options">
        <div className="lg:sticky lg:top-28">
          {header && <div className="mb-8 hidden lg:block">{header}</div>}
          <div className="flex items-baseline gap-3">
            <p className="font-serif text-3xl text-burgundy">{bdt(v?.price)}</p>
            {product.compare_at_price && <><p className="text-espresso-soft line-through">{bdt(product.compare_at_price)}</p><span className="badge bg-espresso text-ivory">Save {bdt(product.compare_at_price - (v?.price ?? 0))}</span></>}
          </div>
          <p className="mt-1 text-xs text-espresso-soft">Price in BDT · SKU {v?.sku}</p>
          <fieldset className="mt-8">
            <legend className="label">Colour — <span className="normal-case tracking-normal text-espresso">{v?.color_name}</span></legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {variants.map((x) => (
                <button key={x.id} onClick={() => setVid(x.id)} aria-pressed={x.id === vid} aria-label={`${x.color_name}${x.stock <= 0 ? " — sold out" : ""}`} title={x.color_name}
                  className={`relative h-10 w-10 rounded-full border transition ${x.id === vid ? "ring-2 ring-gold ring-offset-2" : "border-beige-dark"}`} style={{ background: x.color_hex }}>
                  {x.stock <= 0 && <span className="absolute left-1/2 top-1/2 h-px w-11 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-burgundy" />}
                </button>
              ))}
            </div>
          </fieldset>
          <p className={`mt-6 text-sm ${soldOut ? "text-burgundy" : low ? "text-rosegold" : "text-espresso-soft"}`} role="status">
            {soldOut ? "This colour is sold out." : low ? `Only ${v.stock} left in this colour.` : "In stock · dispatched within 1–2 days"}
          </p>
          {!soldOut && (
            <div className="mt-6 flex items-center gap-4">
              <div className="flex items-center border border-beige-dark">
                <button className="p-3" aria-label="Decrease" onClick={() => setQty((q) => Math.max(1, q - 1))}><IconMinus width={14} /></button>
                <span className="w-8 text-center" aria-live="polite">{qty}</span>
                <button className="p-3 disabled:opacity-30" aria-label="Increase" disabled={qty >= Math.min(10, v.stock)} onClick={() => setQty((q) => Math.min(q + 1, v.stock, 10))}><IconPlus width={14} /></button>
              </div>
            </div>
          )}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button disabled={soldOut || busy} onClick={async () => { setBusy(true); await add(v.id, qty); setBusy(false); }} className="btn-outline">{busy ? "Adding…" : "Add to bag"}</button>
            <button disabled={soldOut || busy} onClick={async () => { setBusy(true); const ok = await add(v.id, qty, { open: false }); setBusy(false); if (ok) router.push("/checkout"); }} className="btn-primary">Buy now</button>
          </div>
          {soldOut && <a href="#ask" className="btn-outline mt-3 w-full">Ask about availability</a>}
          <div className="mt-5 flex gap-6 text-[12px] uppercase tracking-[0.18em] text-burgundy">
            <button onClick={async () => { const r = await toggleWishlistAction(product.id); if ("needsLogin" in r && r.needsLogin) router.push(`/account/login?next=/product/${product.slug}`); else if ("saved" in r) setSaved(!!r.saved); }} className="flex items-center gap-2" aria-pressed={saved}><IconHeart filled={saved} width={16} />{saved ? "Saved" : "Wishlist"}</button>
            <button onClick={async () => { const url = window.location.href; try { if (navigator.share) await navigator.share({ title: product.name, url }); else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } } catch {} }} className="flex items-center gap-2"><IconShare width={16} />{copied ? "Link copied" : "Share"}</button>
            <a href="#ask" className="link-u">Ask about this saree</a>
          </div>
        </div>
      </section>
    </div>
  );
}
