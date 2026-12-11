import { sql } from "@/lib/db";
import { bdt, dateFmt } from "@/lib/format";
import { requireAdmin } from "@/server/auth";
import { saveCouponAction } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/AdminForm";
import { Card, F, In, PageHead, Pill, Sel, Table } from "@/components/admin/ui";

function CouponFields({ c }: { c?: any }) {
  const dt = (d: string | null) => (d ? new Date(d).toISOString().slice(0, 16) : "");
  return (<>
    {c && <input type="hidden" name="id" value={c.id} />}
    <F label="Code"><In name="code" defaultValue={c?.code} required /></F>
    <F label="Type"><Sel name="discount_type" defaultValue={c?.discount_type ?? "percent"}><option value="percent">Percent</option><option value="fixed">Fixed ৳</option><option value="free_delivery">Free delivery</option></Sel></F>
    <F label="Value"><In name="value" type="number" step="1" defaultValue={c?.value ?? 10} /></F>
    <F label="Min order ৳"><In name="min_order_amount" type="number" defaultValue={c?.min_order_amount ?? 0} /></F>
    <F label="Max discount ৳"><In name="max_discount" type="number" defaultValue={c?.max_discount ?? ""} /></F>
    <F label="Total uses limit"><In name="usage_limit" type="number" defaultValue={c?.usage_limit ?? ""} /></F>
    <F label="Per-customer limit"><In name="per_user_limit" type="number" defaultValue={c?.per_user_limit ?? ""} /></F>
    <F label="Members only"><Sel name="members_only_tier" defaultValue={c?.members_only_tier ?? ""}><option value="">Everyone</option><option value="gold">Gold+</option><option value="platinum">Platinum+</option><option value="elite">Elite</option></Sel></F>
    <F label="Starts"><In name="starts_at" type="datetime-local" defaultValue={dt(c?.starts_at)} /></F>
    <F label="Ends"><In name="ends_at" type="datetime-local" defaultValue={dt(c?.ends_at)} /></F>
    <F label="Description" className="md:col-span-2"><In name="description" defaultValue={c?.description ?? ""} /></F>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={c?.is_active ?? true} /> Active</label>
  </>);
}
export default async function Coupons() {
  await requireAdmin();
  const rows = await sql`select c.*, coalesce((select sum(amount) from coupon_redemptions r where r.coupon_id = c.id), 0) given from coupons c order by created_at desc`;
  return (
    <div className="space-y-6"><PageHead title="Coupons & promotions" sub="Discounts are always recalculated on the server at checkout." />
      <Card title="New coupon"><AdminForm action={saveCouponAction} submit="Create coupon" className="grid gap-3 md:grid-cols-6"><CouponFields /></AdminForm></Card>
      <Table head={["Code", "Offer", "Min", "Used", "Discount given", "Window", "Status", ""]}>
        {rows.map((c) => <tr key={c.id} className="align-top"><td className="px-4 py-2 font-mono">{c.code}</td><td className="px-4">{c.discount_type === "percent" ? `${c.value}%` : c.discount_type === "fixed" ? bdt(c.value) : "Free delivery"}{c.max_discount && ` (max ${bdt(c.max_discount)})`}{c.members_only_tier && <span className="text-xs"> · {c.members_only_tier}+</span>}</td><td className="px-4">{bdt(c.min_order_amount)}</td><td className="px-4">{c.used_count}{c.usage_limit ? ` / ${c.usage_limit}` : ""}</td><td className="px-4">{bdt(c.given)}</td><td className="px-4 text-xs">{c.starts_at ? dateFmt(c.starts_at) : "—"} → {c.ends_at ? dateFmt(c.ends_at) : "—"}</td><td className="px-4"><Pill v={c.is_active ? "active" : "draft"} /></td>
          <td className="px-4 py-2"><details><summary className="cursor-pointer text-xs underline">Edit</summary><AdminForm action={saveCouponAction} submit="Save" className="mt-2 grid w-[520px] grid-cols-2 gap-2"><CouponFields c={c} /></AdminForm></details></td></tr>)}
      </Table>
    </div>
  );
}
