import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/server/auth";
import { sql } from "@/lib/db";
import { bdt, dateTimeFmt, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/format";
import { OrderActions } from "@/components/shop/OrderActions";

const STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"];
export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("/account/orders"); const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [o] = await sql`select * from orders where id = ${id} and user_id = ${user.id}`;
  if (!o) notFound();
  const [items, history] = await Promise.all([sql`select * from order_items where order_id = ${id}`, sql`select * from order_status_history where order_id = ${id} order by created_at`]);
  const step = STEPS.indexOf(o.status);
  return (
    <div>
      <Link href="/account/orders" className="text-xs uppercase tracking-widest underline">← All orders</Link>
      <h1 className="mt-4 text-5xl text-burgundy">{o.order_number}</h1>
      <p className="mt-2 text-espresso-soft">{dateTimeFmt(o.created_at)} · {ORDER_STATUS_LABEL[o.status]} · {PAYMENT_STATUS_LABEL[o.payment_status]}</p>
      {step >= 0 && (
        <ol className="mt-10 grid grid-cols-5 gap-2" aria-label="Order progress">{STEPS.map((s, i) => <li key={s} className="text-center"><div className={`h-1 ${i <= step ? "bg-gold" : "bg-beige"}`} /><p className={`mt-2 text-[11px] uppercase tracking-wider ${i <= step ? "text-burgundy" : "text-espresso-soft"}`}>{ORDER_STATUS_LABEL[s]}</p></li>)}</ol>
      )}
      {o.tracking_number && <p className="mt-6 text-sm">Courier: <b>{o.courier}</b> · Tracking number <b>{o.tracking_number}</b></p>}
      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <div><ul className="divide-y divide-beige border-y border-beige">{items.map((i) => <li key={i.id} className="flex gap-4 py-4">{i.image_url && <img src={i.image_url} alt="" className="h-20 w-16 object-cover" />}<div className="flex-1"><p className="font-serif text-lg text-burgundy">{i.product_name}</p><p className="text-sm text-espresso-soft">{i.color_name} × {i.quantity}</p></div><p>{bdt(i.line_total)}</p></li>)}</ul>
          <dl className="mt-4 space-y-1 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{bdt(o.subtotal)}</dd></div>{Number(o.discount) > 0 && <div className="flex justify-between"><dt>Discount ({o.coupon_code})</dt><dd>−{bdt(o.discount)}</dd></div>}<div className="flex justify-between"><dt>Delivery</dt><dd>{bdt(o.delivery_charge)}</dd></div><div className="flex justify-between font-serif text-2xl text-burgundy"><dt>Total</dt><dd>{bdt(o.total)}</dd></div>{o.points_awarded > 0 && <p className="text-gold-deep">+{o.points_awarded} Privilege points earned</p>}</dl>
        </div>
        <div>
          <p className="eyebrow">Delivering to</p><p className="mt-2 text-sm">{o.full_name}<br />{o.address_line}<br />{o.area}, {o.district}<br />{o.phone}</p>
          <p className="eyebrow mt-8">Timeline</p>
          <ol className="mt-3 space-y-3 border-l border-gold pl-5 text-sm">{history.map((h) => <li key={h.id}><p>{ORDER_STATUS_LABEL[h.status] ?? h.status}</p><p className="text-xs text-espresso-soft">{dateTimeFmt(h.created_at)}{h.note ? ` · ${h.note}` : ""}</p></li>)}</ol>
          <OrderActions orderId={o.id} canCancel={o.status === "pending"} canReturn={o.status === "delivered" && !!o.delivered_at && Date.now() - new Date(o.delivered_at).getTime() < 7 * 864e5} />
        </div>
      </div>
    </div>
  );
}
