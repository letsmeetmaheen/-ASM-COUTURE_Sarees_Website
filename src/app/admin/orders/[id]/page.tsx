import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { bdt, dateTimeFmt, ORDER_STATUS_LABEL } from "@/lib/format";
import { allowedNextStatuses } from "@/server/orders";
import { updateOrderStatusAction, verifyPaymentAction, processRefundAction } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/AdminForm";
import { Card, F, In, PageHead, Pill, Sel, Ta, Table } from "@/components/admin/ui";

export default async function OrderAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [o] = await sql`select o.*, u.email as account_email from orders o left join users u on u.id = o.user_id where o.id = ${id}`;
  if (!o) notFound();
  const [items, history, payments, txs, refunds] = await Promise.all([
    sql`select * from order_items where order_id = ${id}`,
    sql`select h.*, p.full_name actor from order_status_history h left join profiles p on p.user_id = h.actor_id where order_id = ${id} order by created_at`,
    sql`select * from payments where order_id = ${id} order by created_at`,
    sql`select t.* from payment_transactions t join payments p on p.id = t.payment_id where p.order_id = ${id} order by t.created_at`,
    sql`select * from refunds where order_id = ${id} order by created_at`,
  ]);
  const next = allowedNextStatuses(o.status);
  return (
    <div>
      <PageHead title={`Order ${o.order_number}`} sub={`Placed ${dateTimeFmt(o.created_at)}`} actions={<div className="flex gap-2"><Link href={`/admin/orders/${id}/invoice`} className="rounded border border-burgundy px-4 py-2 text-sm text-burgundy">Invoice / print</Link><Link href="/admin/orders" className="rounded border px-4 py-2 text-sm">Back</Link></div>} />
      <div className="mb-6 flex flex-wrap gap-2"><Pill v={o.status} /><Pill v={o.payment_status} /><span className="text-xs uppercase text-espresso-soft">{o.payment_method} · {o.delivery_method}</span></div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Items">
            <Table head={["", "Product", "SKU", "Price", "Qty", "Total"]}>
              {items.map((i) => <tr key={i.id}><td className="px-4 py-2">{i.image_url && <img src={i.image_url} alt="" className="h-14 w-11 object-cover" />}</td><td className="px-4">{i.product_name}<br /><span className="text-xs text-espresso-soft">{i.color_name}</span></td><td className="px-4 text-xs">{i.sku}</td><td className="px-4">{bdt(i.unit_price)}</td><td className="px-4">{i.quantity}</td><td className="px-4">{bdt(i.line_total)}</td></tr>)}
            </Table>
            <dl className="ml-auto mt-4 max-w-xs space-y-1 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{bdt(o.subtotal)}</dd></div><div className="flex justify-between"><dt>Discount {o.coupon_code && `(${o.coupon_code})`}</dt><dd>−{bdt(o.discount)}</dd></div><div className="flex justify-between"><dt>Delivery</dt><dd>{bdt(o.delivery_charge)}</dd></div><div className="flex justify-between border-t pt-1 font-semibold"><dt>Total</dt><dd>{bdt(o.total)}</dd></div></dl>
          </Card>
          <Card title="Payments">
            <Table head={["Provider", "Amount", "Status", "Tran ID", "Val ID / card", "Verified"]}>{payments.map((p) => <tr key={p.id}><td className="px-4 py-2 uppercase">{p.provider}</td><td className="px-4">{bdt(p.amount)}</td><td className="px-4"><Pill v={p.status} /></td><td className="px-4 font-mono text-xs">{p.tran_id ?? "—"}</td><td className="px-4 text-xs">{p.val_id ?? "—"} {p.card_type}</td><td className="px-4 text-xs">{p.verified_at ? dateTimeFmt(p.verified_at) : "—"}</td></tr>)}</Table>
            {txs.length > 0 && <details className="mt-3 text-xs"><summary className="cursor-pointer">Gateway log ({txs.length})</summary><ul className="mt-2 space-y-1 font-mono">{txs.map((t) => <li key={t.id}>{dateTimeFmt(t.created_at)} · {t.event} · {t.verified ? "verified" : "unverified"} · {JSON.stringify(t.payload).slice(0, 180)}</li>)}</ul></details>}
            {o.payment_status !== "paid" && o.status !== "cancelled" && (
              <AdminForm action={verifyPaymentAction} submit={o.payment_method === "cod" ? "Record cash received" : "Verify with SSLCommerz"} className="mt-4 flex flex-wrap items-end gap-3">
                <input type="hidden" name="order_id" value={o.id} />
                {o.payment_method === "sslcommerz" && <F label="val_id (from merchant panel)"><In name="val_id" placeholder="optional if already stored" /></F>}
              </AdminForm>
            )}
            {refunds.length > 0 && <div className="mt-4"><p className="mb-2 text-sm font-medium">Refunds</p>{refunds.map((r) => <div key={r.id} className="flex flex-wrap items-center gap-3 border-t py-2 text-sm"><span>{bdt(r.amount)} · {r.reason}</span><Pill v={r.status} />{r.status !== "processed" && r.status !== "rejected" && <>{(["approved", "processed", "rejected"] as const).map((s) => <form key={s} action={processRefundAction.bind(null, r.id, s)}><button className="text-xs underline">Mark {s}</button></form>)}</>}</div>)}<p className="mt-1 text-xs text-espresso-soft">Issue the money back via the SSLCommerz merchant panel or bKash/Nagad, then mark the refund processed here.</p></div>}
          </Card>
          <Card title="Timeline"><ol className="space-y-2 border-l border-gold pl-4 text-sm">{history.map((h) => <li key={h.id}><b>{ORDER_STATUS_LABEL[h.status] ?? h.status}</b> · <span className="text-xs text-espresso-soft">{dateTimeFmt(h.created_at)}{h.actor ? ` · ${h.actor}` : ""}</span>{h.note && <p className="text-xs">{h.note}</p>}</li>)}</ol></Card>
        </div>
        <div className="space-y-6">
          <Card title="Update status">
            {next.length === 0 ? <p className="text-sm text-espresso-soft">This order is closed.</p> : (
              <AdminForm action={updateOrderStatusAction} submit="Update order">
                <input type="hidden" name="order_id" value={o.id} />
                <F label="New status"><Sel name="status">{next.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}</Sel></F>
                <div className="grid grid-cols-2 gap-2"><F label="Courier"><In name="courier" defaultValue={o.courier ?? ""} placeholder="Pathao, Steadfast…" /></F><F label="Tracking no."><In name="tracking" defaultValue={o.tracking_number ?? ""} /></F></div>
                <F label="Note (visible in timeline)"><Ta name="note" rows={2} /></F>
                {next.includes("returned") && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="restock" /> Return items to stock (if resaleable)</label>}
                <p className="text-xs text-espresso-soft">Cancelling restores stock automatically. Delivered COD orders are marked paid and loyalty points are awarded.</p>
              </AdminForm>
            )}
          </Card>
          <Card title="Customer">
            <p className="text-sm">{o.full_name}<br />{o.phone}<br />{o.email}</p>
            {o.user_id ? <Link href={`/admin/customers/${o.user_id}`} className="mt-2 inline-block text-sm underline">View account</Link> : <p className="mt-2 text-xs text-espresso-soft">Guest checkout</p>}
            <p className="mt-4 text-[11px] uppercase tracking-wider text-espresso-soft">Delivery</p><p className="text-sm">{o.address_line}<br />{o.area}, {o.district}</p>
            {o.notes && <><p className="mt-4 text-[11px] uppercase tracking-wider text-espresso-soft">Notes</p><p className="whitespace-pre-line text-sm">{o.notes}</p></>}
            {o.cancel_reason && <p className="mt-4 text-sm text-rose-700">Cancelled: {o.cancel_reason}</p>}
            {o.points_awarded > 0 && <p className="mt-4 text-sm">Points awarded: {o.points_awarded}</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}
