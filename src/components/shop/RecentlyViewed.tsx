"use client";
import { useEffect, useState } from "react";
import { ProductCard } from "./ProductCard";
import { recentlyViewedAction } from "@/app/actions/catalog";
import type { ProductCard as P } from "@/server/catalog";

export function RecentlyViewed({ exclude }: { exclude?: string }) {
  const [items, setItems] = useState<P[]>([]);
  useEffect(() => {
    let ids: string[] = [];
    try { ids = JSON.parse(localStorage.getItem("asme-recent") ?? "[]"); } catch {}
    ids = ids.filter((i) => i !== exclude).slice(0, 4);
    if (ids.length) recentlyViewedAction(ids).then(setItems).catch(() => {});
  }, [exclude]);
  if (!items.length) return null;
  return (
    <section className="container-x py-16" aria-label="Recently viewed">
      <p className="eyebrow">Recently viewed</p><h2 className="mb-10 mt-3 text-4xl text-burgundy">Still thinking of…</h2>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </section>
  );
}
