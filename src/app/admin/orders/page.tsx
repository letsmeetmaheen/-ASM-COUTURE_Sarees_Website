import Link from "next/link";
import { sql } from "@/lib/db";
import { bdt, dateTimeFmt } from "@/lib/format";
import { PageHead, Pill, SearchBar, Table, inputCls } from "@/components/admin/ui";

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "return_requested", "returned"];
export default async function Orders({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; payment?: string; page?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const conds = [sql`true`];
  if (sp.q) conds.push(sql`(o.order_number ilike ${"%" + sp.q + "%"} or o.full_name ilike ${"%" + sp.q + "%"} or o.phone like ${"%" + sp.q.replace(/\D/g, "") + "%"} or o.email ilike ${"%" + sp.q + "%"})`);
  if (sp.status && STATUSES.includes(sp.status)) conds.push(sql`o.status = ${sp.status}`);
  if (sp.payment) conds.push(sql`o.payment_status = ${sp.payment}`);
  const where = conds.reduce((a, c) => sql`${a} and ${c}`);
  const [rows, [{ n }]] = await Promise.all([
    sql`select o.*, (select count(*)::int from order_items where order_id = o.id) items from orders o where ${where} order by created_at desc limit 30 offset ${(page - 1) * 30}`,
    sql`select count(*)::int n from orders o where ${where}`,
  ]);
  return (
    <div>
      <PageHead title="Orders" sub={`${n} orders`} actions={<a href={`/api/admin/export/orders?${new URLSearchParams(sp as Record<string, string>)}`} className="rounded border border-burgundy px-4 py-2 text-sm text-burgundy">Export CSV</a>} />
      <SearchBar q={sp.q} extra={<>
        <select name="status" defaultValue={sp.status ?? ""} className={`${inputCls} max-w-[180px]`}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select>
        <select name="payment" defaultValue={sp.payment ?? ""} className={`${inputCls} max-w-[160px]`}><option value="">All payments</option>{["unpaid", "pending", "paid", "failed", "refunded"].map((s) => <option key={s}>{s}</option>)}</select>
      </>} />
      <Table head={["Order", "Placed", "Customer", "Items", "Total", "Method", "Payment", "Status"]}>
        {rows.map((o) => <tr key={o.id} className="hover:bg-ivory-warm"><td className="px-4 py-2.5"><Link className="font-medium text-burgundy underline" href={`/admin/orders/${o.id}`}>{o.order_number}</Link></td><td className="px-4 text-xs">{dateTimeFmt(o.created_at)}</td><td className="px-4">{o.full_name}<br /><span className="text-xs text-espresso-soft">{o.phone} · {o.district}</span></td><td className="px-4">{o.items}</td><td className="px-4">{bdt(o.total)}</td><td className="px-4 uppercase">{o.payment_method}</td><td className="px-4"><Pill v={o.payment_status} /></td><td className="px-4"><Pill v={o.status} /></td></tr>)}
      </Table>
      {n > 30 && <div className="mt-4 flex gap-2">{Array.from({ length: Math.ceil(n / 30) }, (_, i) => i + 1).map((p) => <Link key={p} href={`?${new URLSearchParams({ ...(sp as Record<string, string>), page: String(p) })}`} className={`rounded border px-3 py-1 text-sm ${p === page ? "bg-burgundy text-ivory" : ""}`}>{p}</Link>)}</div>}
    </div>
  );
}
