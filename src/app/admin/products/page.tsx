import Link from "next/link";
import { sql } from "@/lib/db";
import { bdt } from "@/lib/format";
import { PageHead, Pill, SearchBar, Table, inputCls } from "@/components/admin/ui";
export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const sp = await searchParams;
  const rows = await sql`select p.id, p.name, p.slug, p.sku_base, p.base_price, p.compare_at_price, p.status, p.is_featured, p.is_new, p.is_bestseller, p.is_limited, c.name category,
    (select url from product_images i where i.product_id = p.id order by sort_order limit 1) image,
    (select coalesce(sum(stock),0)::int from product_variants v where v.product_id = p.id and v.is_active) stock,
    (select count(*)::int from product_variants v where v.product_id = p.id) variants
    from products p join categories c on c.id = p.category_id
    where (${sp.q ?? null}::text is null or p.name ilike ${"%" + (sp.q ?? "") + "%"} or p.sku_base ilike ${"%" + (sp.q ?? "") + "%"}) and (${sp.status || null}::text is null or p.status = ${sp.status || null})
    order by p.created_at desc`;
  return (
    <div>
      <PageHead title="Products" sub={`${rows.length} products`} actions={<Link href="/admin/products/new" className="rounded bg-burgundy px-4 py-2 text-sm text-ivory">Add product</Link>} />
      <SearchBar q={sp.q} extra={<select name="status" defaultValue={sp.status ?? ""} className={`${inputCls} max-w-[160px]`}><option value="">All</option><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select>} />
      <Table head={["", "Product", "Category", "Price", "Stock", "Flags", "Status"]}>
        {rows.map((p) => <tr key={p.id} className="hover:bg-ivory-warm"><td className="px-4 py-2">{p.image && <img src={p.image} alt="" className="h-14 w-11 object-cover" />}</td><td className="px-4"><Link href={`/admin/products/${p.id}`} className="font-medium text-burgundy underline">{p.name}</Link><br /><span className="text-xs text-espresso-soft">{p.sku_base} · {p.variants} colours</span></td><td className="px-4">{p.category}</td><td className="px-4">{bdt(p.base_price)}{p.compare_at_price && <span className="ml-1 text-xs line-through">{bdt(p.compare_at_price)}</span>}</td><td className={`px-4 ${p.stock === 0 ? "text-rose-700" : ""}`}>{p.stock}</td><td className="px-4 text-xs">{[p.is_featured && "Featured", p.is_new && "New", p.is_bestseller && "Best", p.is_limited && "Limited"].filter(Boolean).join(" · ")}</td><td className="px-4"><Pill v={p.status} /></td></tr>)}
      </Table>
    </div>
  );
}
