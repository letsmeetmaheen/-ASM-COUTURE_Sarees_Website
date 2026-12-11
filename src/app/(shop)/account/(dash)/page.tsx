import Link from "next/link";
import { requireUser } from "@/server/auth";
import { sql } from "@/lib/db";
import { bdt, dateFmt, ORDER_STATUS_LABEL } from "@/lib/format";

export default async function Overview({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const user = await requireUser(); const sp = await searchParams;
  const [orders, [counts]] = await Promise.all([
    sql`select id, order_number, status, total, created_at from orders where user_id = ${user.id} order by created_at desc limit 3`,
    sql`select (select count(*)::int from orders where user_id = ${user.id}) orders, (select count(*)::int from wishlists where user_id = ${user.id}) wish, (select count(*)::int from custom_orders where user_id = ${user.id}) reqs`,
  ]);
  return (
    <div>
      {sp.reset && <p className="mb-6 border-l-2 border-gold bg-gold/10 p-4 text-sm">Your password has been updated.</p>}
      <h1 className="text-5xl text-burgundy">My account</h1>
      <div className="mt-10 grid gap-4 sm:grid-cols-4">
        {[["Orders", counts.orders, "/account/orders"], ["Wishlist", counts.wish, "/account/wishlist"], ["Points", user.loyalty_points, "/account/privilege"], ["Design requests", counts.reqs, "/account/requests"]].map(([l, v, h]) => (
          <Link key={l as string} href={h as string} className="card p-6 hover:border-gold"><p className="eyebrow">{l}</p><p className="mt-2 font-serif text-4xl text-burgundy">{v}</p></Link>
        ))}
      </div>
      <h2 className="mb-4 mt-14 font-serif text-2xl text-burgundy">Recent orders</h2>
      {orders.length ? <ul className="divide-y divide-beige border-y border-beige">{orders.map((o) => <li key={o.id}><Link href={`/account/orders/${o.id}`} className="flex justify-between py-4 hover:text-burgundy"><span>{o.order_number} · {dateFmt(o.created_at)}</span><span>{ORDER_STATUS_LABEL[o.status]} · {bdt(o.total)}</span></Link></li>)}</ul> : <p className="text-espresso-soft">No orders yet. <Link className="underline" href="/shop">Begin exploring</Link>.</p>}
    </div>
  );
}
