import type { Metadata } from "next";
import { ProductGrid, parseParams } from "@/components/shop/ProductGrid";

export const metadata: Metadata = { title: "Shop Sarees", description: "Shop luxury sarees — Jamdani, Benarasi, Katan, Muslin, Organza and more. Filter by fabric, colour, occasion and price." };

export default async function Shop({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const p = parseParams(sp);
  const title = p.flag === "new" ? "New Arrivals" : p.flag === "bestseller" ? "Bestsellers" : p.flag === "limited" ? "Limited Edition" : p.q ? "Search" : "All Sarees";
  return (
    <div className="container-x pb-10 pt-14">
      <p className="eyebrow">The Atelier</p>
      <h1 className="mb-12 mt-3 text-5xl text-burgundy sm:text-6xl">{title}</h1>
      <ProductGrid params={p} sp={sp} basePath="/shop" />
    </div>
  );
}
