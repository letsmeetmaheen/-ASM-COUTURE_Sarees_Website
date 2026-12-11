import Link from "next/link";
import { sql } from "@/lib/db";
import { bdt, dateTimeFmt } from "@/lib/format";
import { expireStalePayments } from "@/server/payments/sslcommerz";
import { Card, PageHead, Pill, Stat, Table } from "@/components/admin/ui";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const sp = await searchParams;
  await expireStalePayments().catch(() => 0);
  const [[k], daily, best, low, recent, statusCounts] = await Promise.all([
    sql`select
      coalesce(sum(total) filter (where payment_status = 'paid'), 0) as revenue,
      coalesce(sum(total) filter (where payment_status = 'paid' and created_at >= date_trunc('day', now() at time zone 'Asia/Dhaka') at time zone 'Asia/Dhaka'), 0) as today,
      coalesce(sum(total) filter (where payment_status = 'paid' and created_at >= date_trunc('month', now() at time zone 'Asia/Dhaka') at time zone 'Asia/Dhaka'), 0) as month,
      count(*) filter (where status <> 'cancelled')::int as orders,
      coalesce(avg(total) filter (where status <> 'cancelled'), 0) as aov,
      coalesce(sum(total) filter (where status not in ('cancelled','returned') and payment_status <> 'paid'), 0) as receivable,
      (select count(*)::int from users where role = 'customer') customers
      from orders`,
    sql`select to_char(d, 'DD Mon') label, coalesce(sum(o.total) filter (where o.status not in ('cancelled')), 0)::float total
      from generate_series((now() at time zone 'Asia/Dhaka')::date - 29, (now() at time zone 'Asia/Dhaka')::date, '1 day') d
      left join orders o on (o.created_at at time zone 'Asia/Dhaka')::date = d group by d order by d`,
    sql`select oi.product_name, sum(oi.quantity)::int qty, sum(oi.line_total) revenue from order_items oi join orders o on o.id = oi.order_id where o.status not in ('cancelled','returned') group by oi.product_name order by qty desc limit 6`,
    sql`select v.id, p.id pid, p.name, v.color_name, v.stock, v.low_stock_threshold from product_variants v join products p on p.id = v.product_id where v.is_active and p.status = 'active' and v.stock <= v.low_stock_threshold order by v.stock limit 8`,
    sql`select o.id, o.order_number, o.full_name, o.total, o.payment_method, o.payment_status, o.status, o.created_at from orders o order by created_at desc limit 8`,
    sql`select status, count(*)::int n from orders group by status`,
  ]);
  const sc = Object.fromEntries(statusCounts.map((r) => [r.status, r.n]));
  const max = Math.max(1, ...daily.map((d) => d.total));
  return (
    <div>
      {sp.denied && <p className="mb-4 rounded bg-amber-50 p-3 text-sm">That area needs an admin role.</p>}
      <PageHead title="Dashboard" sub="Revenue counts paid orders only (COD becomes paid on delivery or when cash is recorded)." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <Stat label="Total revenue" value={bdt(k.revenue)} />
        <Stat label="Today" value={bdt(k.today)} />
        <Stat label="This month" value={bdt(k.month)} />
        <Stat label="Avg. order" value={bdt(k.aov)} />
        <Stat label="Orders" value={k.orders} />
        <Stat label="Pending" value={sc.pending ?? 0} href="/admin/orders?status=pending" />
        <Stat label="Delivered" value={sc.delivered ?? 0} href="/admin/orders?status=delivered" />
        <Stat label="Cancelled" value={sc.cancelled ?? 0} href="/admin/orders?status=cancelled" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Customers" value={k.customers} href="/admin/customers" /><Stat label="COD receivable" value={bdt(k.receivable)} hint="Open orders not yet paid" /><Stat label="Processing" value={(sc.confirmed ?? 0) + (sc.processing ?? 0)} href="/admin/orders?status=confirmed" /><Stat label="Shipped" value={sc.shipped ?? 0} href="/admin/orders?status=shipped" /></div>
      <Card title="Order value · last 30 days" className="mt-6">
        <div className="flex h-48 items-end gap-1" role="img" aria-label="Daily order value for the last 30 days">
          {daily.map((d) => <div key={d.label} className="group relative flex-1"><div className="w-full rounded-t bg-burgundy/80 transition hover:bg-gold" style={{ height: `${Math.max(2, (d.total / max) * 176)}px` }} /><span className="pointer-events-none absolute -top-8 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-espresso px-2 py-1 text-[10px] text-ivory group-hover:block">{d.label}: {bdt(d.total)}</span></div>)}
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-espresso-soft"><span>{daily[0]?.label}</span><span>{daily.at(-1)?.label}</span></div>
      </Card>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Recent orders" className="xl:col-span-2" actions={<Link href="/admin/orders" className="text-sm underline">All orders</Link>}>
          <Table head={["Order", "Customer", "Total", "Payment", "Status", "Placed"]}>
            {recent.map((o) => <tr key={o.id}><td className="px-4 py-2"><Link className="text-burgundy underline" href={`/admin/orders/${o.id}`}>{o.order_number}</Link></td><td className="px-4">{o.full_name}</td><td className="px-4">{bdt(o.total)}</td><td className="px-4">{o.payment_method.toUpperCase()} <Pill v={o.payment_status} /></td><td className="px-4"><Pill v={o.status} /></td><td className="px-4 text-xs">{dateTimeFmt(o.created_at)}</td></tr>)}
          </Table>
        </Card>
        <div className="space-y-6">
          <Card title="Bestsellers">{best.length ? <ul className="space-y-2 text-sm">{best.map((b) => <li key={b.product_name} className="flex justify-between"><span>{b.product_name}</span><span className="text-espresso-soft">{b.qty} sold · {bdt(b.revenue)}</span></li>)}</ul> : <p className="text-sm text-espresso-soft">No sales yet.</p>}</Card>
          <Card title="Low stock" actions={<Link href="/admin/inventory" className="text-sm underline">Inventory</Link>}>{low.length ? <ul className="space-y-2 text-sm">{low.map((v) => <li key={v.id} className="flex justify-between"><Link href={`/admin/products/${v.pid}`} className="underline">{v.name} · {v.color_name}</Link><span className={v.stock === 0 ? "text-rose-700" : "text-amber-700"}>{v.stock} left</span></li>)}</ul> : <p className="text-sm text-espresso-soft">All good.</p>}</Card>
        </div>
      </div>
    </div>
  );
}
