import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { sql } from "@/lib/db";
import { bdt, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/format";
import { RetryPayment } from "@/components/shop/RetryPayment";

export const metadata: Metadata = { title: "Order status", robots: { index: false } };

export default async function Complete({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ payment_error?: string; verify?: string }> }) {
  const { id } = await params; const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [o] = await sql`select * from orders where id = ${id}`;
  if (!o) notFound();
  const items = await sql`select product_name, color_name, quantity, line_total, image_url from order_items where order_id = ${id}`;
  const paidOnline = o.payment_method === "sslcommerz" && o.payment_status === "paid";
  const awaiting = o.payment_method === "sslcommerz" && o.payment_status === "pending" && o.status === "pending";
  const failed = o.status === "cancelled";
  return (
    <div className="container-x max-w-3xl pt-16 text-center">
      <p className="eyebrow">{failed ? "Order not completed" : "Thank you"}</p>
      <h1 className="mt-4 text-5xl text-burgundy sm:text-6xl">{failed ? "Your payment didn't go through." : paidOnline || o.payment_method === "cod" ? "Your order is placed." : "Almost there…"}</h1>
      <p className="mt-4 text-espresso-soft">Order <b className="text-burgundy">{o.order_number}</b> · {ORDER_STATUS_LABEL[o.status]} · {PAYMENT_STATUS_LABEL[o.payment_status]}</p>
      {failed && <p className="mx-auto mt-4 max-w-md text-sm">{o.cancel_reason}. No money has been taken for this order; the sarees have been returned to stock. You can try again from your bag.</p>}
      {awaiting && <div className="mx-auto mt-6 max-w-md text-sm">{sp.payment_error ? <p>We couldn't open the payment page.</p> : sp.verify ? <p>We're verifying your payment with the gateway. This page will show “Paid” once confirmed — refresh in a moment.</p> : <p>Your payment hasn't been completed yet.</p>}<RetryPayment orderId={o.id} /></div>}
      {!failed && <p className="mx-auto mt-4 max-w-md text-sm text-espresso-soft">A confirmation has been sent to {o.email}. You can track this order any time with your order number and phone.</p>}
      <ul className="mx-auto mt-12 max-w-lg divide-y divide-beige border-y border-beige text-left">
        {items.map((i, k) => <li key={k} className="flex items-center gap-4 py-4">{i.image_url && <img src={i.image_url} alt="" className="h-20 w-16 object-cover" />}<div className="flex-1"><p className="font-serif text-lg text-burgundy">{i.product_name}</p><p className="text-sm text-espresso-soft">{i.color_name} × {i.quantity}</p></div><p>{bdt(i.line_total)}</p></li>)}
      </ul>
      <dl className="mx-auto mt-6 max-w-lg space-y-1 text-sm">
        <div className="flex justify-between"><dt>Delivery</dt><dd>{bdt(o.delivery_charge)}</dd></div>
        {Number(o.discount) > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{bdt(o.discount)}</dd></div>}
        <div className="flex justify-between font-serif text-2xl text-burgundy"><dt>Total</dt><dd>{bdt(o.total)}</dd></div>
      </dl>
      <div className="mt-12 flex justify-center gap-3"><Link href="/shop" className="btn-outline">Continue shopping</Link><Link href={o.user_id ? `/account/orders/${o.id}` : "/track"} className="btn-primary">Track order</Link></div>
    </div>
  );
}
