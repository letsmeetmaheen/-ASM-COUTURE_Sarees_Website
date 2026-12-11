import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/server/auth";
import { bdt, dateTimeFmt } from "@/lib/format";
import { ProductForm } from "@/components/admin/ProductForm";
import { AdminForm, ConfirmButton } from "@/components/admin/AdminForm";
import { Card, F, In, PageHead, Sel, Table } from "@/components/admin/ui";
import { saveVariantAction, adjustStockAction, uploadImagesAction, deleteImageAction, moveImageAction, deleteProductAction } from "@/app/actions/admin";

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireAdmin();
  const { id } = await params; const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [[p], cats, cols, sel, variants, images, moves] = await Promise.all([
    sql`select * from products where id = ${id}`, sql<{ id: string; name: string }[]>`select id, name from categories order by sort_order`, sql<{ id: string; name: string }[]>`select id, name from collections order by sort_order`,
    sql`select collection_id from product_collections where product_id = ${id}`, sql`select * from product_variants where product_id = ${id} order by sort_order`,
    sql`select * from product_images where product_id = ${id} order by sort_order`,
    sql`select m.*, v.color_name from inventory_movements m join product_variants v on v.id = m.variant_id where v.product_id = ${id} order by m.created_at desc limit 15`,
  ]);
  if (!p) notFound();
  return (
    <div className="space-y-6">
      <PageHead title={p.name} sub={`${p.sku_base} · ${bdt(p.base_price)}`} actions={<div className="flex items-center gap-3">{p.status === "active" && <Link href={`/product/${p.slug}`} target="_blank" className="rounded border px-4 py-2 text-sm">View live</Link>}<ConfirmButton action={deleteProductAction.bind(null, id)} label="Delete / archive" confirmText="Delete this product? (Products with orders are archived instead.)" /></div>} />
      {sp.created && <p className="rounded bg-emerald-50 p-3 text-sm text-emerald-800">Product created. Add colour variants with stock and upload images below, then set the status to Active.</p>}
      <Card title="Details"><ProductForm p={p} categories={cats} collections={cols} selected={sel.map((s) => s.collection_id)} /></Card>
      <Card title="Colour variants & stock">
        <Table head={["Colour", "SKU", "Price", "Stock", "Low at", "Active", "Edit", "Adjust stock"]}>
          {variants.map((v) => (
            <tr key={v.id} className="align-top">
              <td className="px-4 py-3"><span className="mr-2 inline-block h-4 w-4 rounded-full border align-middle" style={{ background: v.color_hex }} />{v.color_name}</td>
              <td className="px-4 py-3 text-xs">{v.sku}</td><td className="px-4 py-3">{v.price_override ? bdt(v.price_override) : "—"}</td>
              <td className={`px-4 py-3 font-semibold ${v.stock <= v.low_stock_threshold ? "text-rose-700" : ""}`}>{v.stock}</td><td className="px-4 py-3">{v.low_stock_threshold}</td><td className="px-4 py-3">{v.is_active ? "Yes" : "No"}</td>
              <td className="px-4 py-3"><details><summary className="cursor-pointer text-xs underline">Edit</summary>
                <AdminForm action={saveVariantAction} submit="Save" className="mt-2 grid w-64 gap-2">
                  <input type="hidden" name="product_id" value={id} /><input type="hidden" name="id" value={v.id} />
                  <In name="color_name" defaultValue={v.color_name} /><In name="color_hex" type="color" defaultValue={v.color_hex} className="h-9" /><In name="sku" defaultValue={v.sku} />
                  <In name="price_override" type="number" placeholder="Price override" defaultValue={v.price_override ?? ""} /><In name="low_stock_threshold" type="number" defaultValue={v.low_stock_threshold} />
                  <label className="text-xs"><input type="checkbox" name="is_active" defaultChecked={v.is_active} /> Active</label>
                </AdminForm></details></td>
              <td className="px-4 py-3"><AdminForm action={adjustStockAction} submit="Apply" className="flex flex-wrap gap-1" btnClass="rounded border border-burgundy px-2 text-xs text-burgundy">
                <input type="hidden" name="variant_id" value={v.id} /><In name="change" type="number" placeholder="+5 / −1" className="w-20" required />
                <Sel name="reason" className="w-28"><option value="restock">Restock</option><option value="adjustment">Adjustment</option><option value="damaged">Damaged</option><option value="return">Return</option></Sel>
              </AdminForm></td>
            </tr>
          ))}
        </Table>
        <details className="mt-4"><summary className="cursor-pointer text-sm text-burgundy underline">Add a colour variant</summary>
          <AdminForm action={saveVariantAction} submit="Add variant" className="mt-3 grid gap-3 md:grid-cols-6">
            <input type="hidden" name="product_id" value={id} />
            <F label="Colour name"><In name="color_name" required /></F><F label="Swatch"><In name="color_hex" type="color" defaultValue="#5B1A2B" className="h-9" /></F>
            <F label="SKU"><In name="sku" defaultValue={`${p.sku_base}-`} required /></F><F label="Price override"><In name="price_override" type="number" /></F>
            <F label="Opening stock"><In name="initial_stock" type="number" defaultValue={0} min={0} /></F><F label="Low-stock alert at"><In name="low_stock_threshold" type="number" defaultValue={2} /></F>
          </AdminForm></details>
      </Card>
      <Card title={`Images (${images.length})`}>
        <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {images.map((im, i) => (
            <div key={im.id} className="text-xs"><img src={im.url} alt={im.alt} className="aspect-[4/5] w-full object-cover" />
              <p className="mt-1 truncate">{im.kind} · {variants.find((v) => v.id === im.variant_id)?.color_name ?? "all colours"}</p>
              <div className="mt-1 flex gap-2">{i > 0 && <form action={moveImageAction.bind(null, im.id, -1)}><button className="underline">←</button></form>}{i < images.length - 1 && <form action={moveImageAction.bind(null, im.id, 1)}><button className="underline">→</button></form>}<ConfirmButton action={deleteImageAction.bind(null, im.id)} label="Delete" confirmText="Delete this image?" className="text-rose-700 underline" /></div>
            </div>
          ))}
        </div>
        <AdminForm action={uploadImagesAction} submit="Upload" className="mt-5 flex flex-wrap items-end gap-3">
          <input type="hidden" name="product_id" value={id} />
          <F label="Images (JPG/PNG/WebP/AVIF, ≤8 MB each)"><input type="file" name="images" multiple accept="image/jpeg,image/png,image/webp,image/avif" required className="text-sm" /></F>
          <F label="View"><Sel name="kind">{["drape", "body", "border", "pallu", "detail", "blouse", "model"].map((k) => <option key={k}>{k}</option>)}</Sel></F>
          <F label="For colour"><Sel name="variant_id"><option value="">All colours</option>{variants.map((v) => <option key={v.id} value={v.id}>{v.color_name}</option>)}</Sel></F>
        </AdminForm>
      </Card>
      <Card title="Inventory history">
        <Table head={["When", "Colour", "Change", "After", "Reason", "Ref / note"]}>{moves.map((m) => <tr key={m.id}><td className="px-4 py-2 text-xs">{dateTimeFmt(m.created_at)}</td><td className="px-4">{m.color_name}</td><td className={`px-4 ${m.change > 0 ? "text-emerald-700" : "text-rose-700"}`}>{m.change > 0 ? "+" : ""}{m.change}</td><td className="px-4">{m.stock_after}</td><td className="px-4">{m.reason}</td><td className="px-4 text-xs">{m.reference ?? m.note}</td></tr>)}</Table>
      </Card>
    </div>
  );
}
