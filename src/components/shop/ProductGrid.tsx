import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "./ProductCard";
import { Filters, SortSelect } from "./Filters";
import { listProducts, getCategories, getCollections, FABRICS, OCCASIONS, COLOR_FAMILIES, type ListParams } from "@/server/catalog";
import { getCurrentUser } from "@/server/auth";
import { sql } from "@/lib/db";

export function parseParams(sp: Record<string, string | string[] | undefined>): ListParams {
  const g = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const flag = g("flag");
  return {
    q: g("q"), category: g("category"), collection: g("collection"), fabric: g("fabric"), color: g("color"), occasion: g("occasion"),
    min: g("min") ? Number(g("min")) : undefined, max: g("max") ? Number(g("max")) : undefined,
    availability: g("availability") === "in_stock" ? "in_stock" : "all", sort: g("sort"), page: Number(g("page") ?? 1) || 1,
    flag: flag === "new" || flag === "bestseller" || flag === "limited" ? flag : undefined,
  };
}

export async function ProductGrid({ params, hidden = [], basePath, sp }: { params: ListParams; hidden?: string[]; basePath: string; sp: Record<string, string | string[] | undefined> }) {
  const [res, cats, cols, user] = await Promise.all([listProducts(params), getCategories(), getCollections(), getCurrentUser()]);
  const wished = user ? new Set((await sql`select product_id from wishlists where user_id = ${user.id}`).map((r) => r.product_id as string)) : new Set<string>();
  const groups = [
    { name: "category", label: "Saree type", options: cats.map((c) => ({ value: c.slug, label: c.name })) },
    { name: "collection", label: "Collection", options: cols.map((c) => ({ value: c.slug, label: c.name })) },
    { name: "fabric", label: "Fabric", options: FABRICS.map((f) => ({ value: f.toLowerCase(), label: f })) },
    { name: "occasion", label: "Occasion", options: Object.entries(OCCASIONS).map(([value, label]) => ({ value, label })) },
    { name: "color", label: "Colour", options: Object.entries(COLOR_FAMILIES).map(([value, swatch]) => ({ value, label: value[0].toUpperCase() + value.slice(1), swatch })) },
  ];
  const pageHref = (n: number) => {
    const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === "string") as [string, string][]);
    q.set("page", String(n));
    return `${basePath}?${q}`;
  };
  return (
    <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
      <Suspense><div><Filters groups={groups} hidden={hidden} /></div></Suspense>
      <div>
        <div className="mb-6 flex items-center justify-between border-b border-beige pb-4">
          <p className="text-sm text-espresso-soft">{res.total} {res.total === 1 ? "saree" : "sarees"}{params.q ? <> for “<span className="text-burgundy">{params.q}</span>”</> : null}</p>
          <Suspense><SortSelect /></Suspense>
        </div>
        {res.items.length === 0 ? (
          <div className="py-24 text-center"><p className="font-serif text-3xl text-burgundy">Nothing matches — yet.</p><p className="mt-3 text-espresso-soft">Try removing a filter, or let us design it for you.</p><div className="mt-8 flex justify-center gap-3"><Link href={basePath} className="btn-outline">Clear filters</Link><Link href="/design-your-elegance" className="btn-primary">Design your own</Link></div></div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:gap-x-6">{res.items.map((p, i) => <ProductCard key={p.id} p={p} wished={wished.has(p.id)} priority={i < 3} />)}</div>
        )}
        {res.pages > 1 && (
          <nav className="mt-16 flex justify-center gap-2" aria-label="Pagination">
            {Array.from({ length: res.pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={pageHref(n)} aria-current={n === res.page ? "page" : undefined} className={`flex h-10 w-10 items-center justify-center border text-sm ${n === res.page ? "border-burgundy bg-burgundy text-ivory" : "border-beige-dark hover:border-burgundy"}`}>{n}</Link>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
