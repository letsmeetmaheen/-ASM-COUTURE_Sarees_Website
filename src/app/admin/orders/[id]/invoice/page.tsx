import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { bdt, dateFmt, PAYMENT_STATUS_LABEL } from "@/lib/format";
import { getSettings } from "@/server/settings";
import { PrintButton } from "@/components/admin/PrintButton";

export default async function Invoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [[o], items, s] = await Promise.all([sql`select * from orders where id = ${id}`, sql`select * from order_items where order_id = ${id}`, getSettings()]);
  if (!o) notFound();
  const c = s.contact ?? {};
  return (
    <div className="mx-auto max-w-3xl bg-white p-10 shadow print:p-0 print:shadow-none">
      <div className="no-print mb-6 flex justify-end"><PrintButton /></div>
      <header className="flex items-start justify-between border-b-2 border-gold pb-6">
        <div><p className="font-serif text-4xl tracking-[0.3em] text-burgundy">ASMÉ</p><p className="text-[9px] tracking-[0.6em] text-gold-deep">COUTURE</p><p className="mt-3 font-serif text-sm italic text-espresso-soft">The Art of Elegance.</p></div>
        <div className="text-right text-xs text-espresso-soft"><p>{c.address}</p><p>{c.phone} · {c.email}</p></div>
      </header>
      <div className="mt-8 flex justify-between text-sm">
        <div><p className="text-[10px] uppercase tracking-[0.2em] text-gold-deep">Billed & delivered to</p><p className="mt-1">{o.full_name}<br />{o.address_line}<br />{o.area}, {o.district}<br />{o.phone}<br />{o.email}</p></div>
        <div className="text-right"><p className="font-serif text-3xl text-burgundy">Invoice</p><p className="mt-1">No. {o.order_number}</p><p>Date {dateFmt(o.created_at)}</p><p>Payment: {o.payment_method === "cod" ? "Cash on delivery" : "Online (SSLCommerz)"} — {PAYMENT_STATUS_LABEL[o.payment_status]}</p></div>
      </div>
      <table className="mt-8 w-full text-sm"><thead className="border-b border-beige-dark text-left text-[10px] uppercase tracking-[0.2em] text-espresso-soft"><tr><th className="py-2">Item</th><th>SKU</th><th className="text-right">Price</th><th className="text-right">Qty</th><th className="text-right">Amount</th></tr></thead>
        <tbody className="divide-y divide-beige">{items.map((i) => <tr key={i.id}><td className="py-3">{i.product_name}<br /><span className="text-xs text-espresso-soft">{i.color_name}</span></td><td className="text-xs">{i.sku}</td><td className="text-right">{bdt(i.unit_price)}</td><td className="text-right">{i.quantity}</td><td className="text-right">{bdt(i.line_total)}</td></tr>)}</tbody></table>
      <dl className="ml-auto mt-6 max-w-xs space-y-1 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{bdt(o.subtotal)}</dd></div>{Number(o.discount) > 0 && <div className="flex justify-between"><dt>Discount ({o.coupon_code})</dt><dd>−{bdt(o.discount)}</dd></div>}<div className="flex justify-between"><dt>Delivery</dt><dd>{bdt(o.delivery_charge)}</dd></div><div className="flex justify-between border-t-2 border-gold pt-2 font-serif text-2xl text-burgundy"><dt>Total</dt><dd>{bdt(o.total)}</dd></div></dl>
      <footer className="mt-16 border-t border-beige pt-6 text-center text-xs text-espresso-soft"><p className="font-serif text-base italic text-burgundy">Thank you for choosing ASMÉ COUTURE.</p><p className="mt-2">{s.returns?.policy}</p></footer>
    </div>
  );
}
