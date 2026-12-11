import Link from "next/link";
import { sql } from "@/lib/db";
import { dateTimeFmt } from "@/lib/format";
import { adjustStockAction } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/AdminForm";
import { Card, In, PageHead, Sel, Table } from "@/components/admin/ui";
export default async function Inventory({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const sp = await searchParams;
  const [rows, moves] = await Promise.all([
    sql`select v.*, p.name, p.id pid from product_variants v join products p on p.id = v.product_id where v.is_active and p.status <> 'archived' ${sp.all ? sql`` : sql`and v.stock <= v.low_stock_threshold`} order by v.stock, p.name`,
    sql`select m.*, v.color_name, p.name, pr.full_name actor from inventory_movements m join product_variants v on v.id = m.variant_id join products p on p.id = v.product_id left join profiles pr on pr.user_id = m.actor_id order by m.created_at desc limit 40`,
  ]);
  return (
    <div className="space-y-6">
      <PageHead title="Inventory" sub="Stock is decremented atomically at checkout and restored on cancellation. It can never go below zero." actions={<Link href={sp.all ? "/admin/inventory" : "/admin/inventory?all=1"} className="rounded border px-4 py-2 text-sm">{sp.all ? "Show low stock only" : "Show all variants"}</Link>} />
      <Card title={sp.all ? "All variants" : "Low-stock alerts"}>
        {rows.length === 0 ? <p className="text-sm text-espresso-soft">Nothing is running low.</p> : (
          <Table head={["Product", "Colour", "SKU", "Stock", "Alert at", "Adjust"]}>
            {rows.map((v) => <tr key={v.id}><td className="px-4 py-2"><Link href={`/admin/products/${v.pid}`} className="underline">{v.name}</Link></td><td className="px-4">{v.color_name}</td><td className="px-4 text-xs">{v.sku}</td><td className={`px-4 font-semibold ${v.stock === 0 ? "text-rose-700" : v.stock <= v.low_stock_threshold ? "text-amber-700" : ""}`}>{v.stock}</td><td className="px-4">{v.low_stock_threshold}</td>
              <td className="px-4 py-2"><AdminForm action={adjustStockAction} submit="Apply" className="flex gap-1" btnClass="rounded border border-burgundy px-2 text-xs text-burgundy"><input type="hidden" name="variant_id" value={v.id} /><In name="change" type="number" placeholder="+10" className="w-20" required /><Sel name="reason" className="w-28"><option value="restock">Restock</option><option value="adjustment">Adjustment</option><option value="damaged">Damaged</option><option value="return">Return</option></Sel><In name="note" placeholder="Note" className="w-32" /></AdminForm></td></tr>)}
          </Table>
        )}
      </Card>
      <Card title="Recent movements">
        <Table head={["When", "Product", "Change", "After", "Reason", "Reference", "By"]}>{moves.map((m) => <tr key={m.id}><td className="px-4 py-2 text-xs">{dateTimeFmt(m.created_at)}</td><td className="px-4">{m.name} · {m.color_name}</td><td className={`px-4 ${m.change > 0 ? "text-emerald-700" : "text-rose-700"}`}>{m.change > 0 ? "+" : ""}{m.change}</td><td className="px-4">{m.stock_after}</td><td className="px-4">{m.reason}</td><td className="px-4 text-xs">{m.reference ?? m.note ?? ""}</td><td className="px-4 text-xs">{m.actor ?? (m.reason === "order" ? "Customer" : "System")}</td></tr>)}</Table>
      </Card>
    </div>
  );
}
