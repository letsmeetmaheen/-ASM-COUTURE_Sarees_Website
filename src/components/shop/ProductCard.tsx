"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import type { ProductCard as P } from "@/server/catalog";
import { bdt } from "@/lib/format";
import { useCart } from "./CartProvider";
import { toggleWishlistAction } from "@/app/actions/cart";
import { IconHeart } from "@/components/icons";

export function ProductCard({ p, wished = false, priority = false }: { p: P; wished?: boolean; priority?: boolean }) {
  const { add } = useCart();
  const router = useRouter();
  const [saved, setSaved] = useState(wished);
  const [adding, setAdding] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const soldOut = p.total_stock <= 0;
  const lowStock = !soldOut && p.total_stock <= 2;

  return (
    <motion.article className="group relative" style={{ perspective: 900 }}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setTilt({ x: ((e.clientY - r.top) / r.height - 0.5) * -5, y: ((e.clientX - r.left) / r.width - 0.5) * 5 }); }}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}>
      <motion.div animate={{ rotateX: tilt.x, rotateY: tilt.y }} transition={{ type: "spring", stiffness: 120, damping: 14 }} className="relative aspect-[4/5] overflow-hidden bg-beige" style={{ transformStyle: "preserve-3d" }}>
        <Link href={`/product/${p.slug}`} aria-label={p.name} className="block h-full">
          {p.image && <img src={p.image} alt={`${p.name} — ${p.fabric}`} loading={priority ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover transition duration-[1.2s] ease-silk group-hover:scale-[1.04] group-hover:opacity-0" />}
          {p.image2 && <img src={p.image2} alt="" loading="lazy" className="absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-0 transition duration-[1.2s] ease-silk group-hover:scale-100 group-hover:opacity-100" />}
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {p.is_limited && <span className="badge bg-burgundy text-gold-light">Limited{p.limited_edition_size ? ` · ${p.limited_edition_size} made` : ""}</span>}
          {p.is_new && <span className="badge bg-ivory/90 text-burgundy">New</span>}
          {p.is_bestseller && <span className="badge bg-gold/90 text-espresso">Bestseller</span>}
          {p.compare_at_price && <span className="badge bg-espresso text-ivory">−{Math.round((1 - p.price / p.compare_at_price) * 100)}%</span>}
        </div>
        <button onClick={async () => { const r = await toggleWishlistAction(p.id); if ("needsLogin" in r && r.needsLogin) router.push(`/account/login?next=/product/${p.slug}`); else if ("saved" in r) setSaved(!!r.saved); }}
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={saved}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-ivory/85 text-burgundy backdrop-blur transition hover:bg-ivory"><IconHeart filled={saved} width={17} /></button>
        <div className="absolute inset-x-3 bottom-3 flex translate-y-3 gap-2 opacity-100 transition duration-500 ease-silk lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
          <button disabled={soldOut || adding || !p.default_variant_id} onClick={async () => { setAdding(true); await add(p.default_variant_id!); setAdding(false); }}
            className="flex-1 bg-burgundy/95 py-2.5 text-[11px] uppercase tracking-[0.2em] text-ivory backdrop-blur hover:bg-burgundy-deep disabled:bg-espresso/70">
            {soldOut ? "Sold out" : adding ? "Adding…" : p.colors.length > 1 ? `Add · ${p.colors.find((c) => c.stock > 0)?.name ?? ""}` : "Add to bag"}
          </button>
          <Link href={`/product/${p.slug}`} className="bg-ivory/90 px-3 py-2.5 text-[11px] uppercase tracking-[0.2em] text-burgundy backdrop-blur">View</Link>
        </div>
      </motion.div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.22em] text-gold-deep">{p.category_name}</p>
          <h3 className="mt-1 truncate font-serif text-[22px] leading-tight text-burgundy"><Link href={`/product/${p.slug}`}>{p.name}</Link></h3>
          <p className="mt-0.5 text-xs text-espresso-soft">{p.fabric}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[15px]">{bdt(p.price)}</p>
          {p.compare_at_price && <p className="text-xs text-espresso-soft line-through">{bdt(p.compare_at_price)}</p>}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <div className="flex gap-1.5" aria-label="Available colours">
          {p.colors.map((c) => <span key={c.name} title={`${c.name}${c.stock <= 0 ? " (sold out)" : ""}`} className={`h-3.5 w-3.5 rounded-full border border-beige-dark ${c.stock <= 0 ? "opacity-30" : ""}`} style={{ background: c.hex }} />)}
        </div>
        <p className={`text-[11px] ${soldOut ? "text-burgundy" : lowStock ? "text-rosegold" : "text-espresso-soft"}`}>{soldOut ? "Sold out" : lowStock ? `Only ${p.total_stock} left` : "In stock"}</p>
      </div>
    </motion.article>
  );
}
