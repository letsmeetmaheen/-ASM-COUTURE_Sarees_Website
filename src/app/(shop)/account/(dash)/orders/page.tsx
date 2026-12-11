import Link from "next/link";
import { requireUser } from "@/server/auth";
import { sql } from "@/lib/db";
import { bdt, dateFmt, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/format";
export default async function Orders() {
  const user = await requireUser("/account/orders");
  const orders = await sql`select o.id, o.order_number, o.status, o.payment_status, o.total, o.created_at, (select count(*)::int from order_items where order_id = o.id) items from orders o where user_id = ${user.id} order by created_at desc`;
  return (
    <div><h1 className="mb-8 text-5xl text-burgundy">Orders</h1>
      {orders.length === 0 ? <p className="text-espresso-soft">You haven't placed an order yet.</p> : (
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="eyebrow"><tr><th className="py-3">Order</th><th>Date</th><th>Items</th><th>Status</th><th>Payment</th><th className="text-right">Total</th></tr></thead>
          <tbody className="divide-y divide-beige">{orders.map((o) => <tr key={o.id}><td className="py-4"><Link className="underline" href={`/account/orders/${o.id}`}>{o.order_number}</Link></td><td>{dateFmt(o.created_at)}</td><td>{o.items}</td><td>{ORDER_STATUS_LABEL[o.status]}</td><td>{PAYMENT_STATUS_LABEL[o.payment_status]}</td><td className="text-right">{bdt(o.total)}</td></tr>)}</tbody></table></div>
      )}
    </div>
  );
}
