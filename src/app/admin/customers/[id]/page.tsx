import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { getCurrentUser } from "@/server/auth";
import { bdt, dateFmt, dateTimeFmt } from "@/lib/format";
import { updateCustomerAction } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/AdminForm";
import { Card, F, In, PageHead, Pill, Sel, Table } from "@/components/admin/ui";
export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const me = await getCurrentUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [[c], orders, addresses, support, loyalty] = await Promise.all([
    sql`select u.*, p.* from users u join profiles p on p.user_id = u.id where u.id = ${id}`,
    sql`select id, order_number, status, payment_status, total, created_at from orders where user_id = ${id} order by created_at desc`,
    sql`select * from addresses where user_id = ${id}`,
    sql`select subject, status, created_at from support_messages where user_id = ${id} order by created_at desc limit 10`,
    sql`select * from loyalty_transactions where user_id = ${id} order by created_at desc limit 10`,
  ]);
  if (!c) notFound();
  return (
    <div className="space-y-6">
      <PageHead title={c.full_name} sub={`${c.email} · ${c.phone ?? "no phone"} · joined ${dateFmt(c.created_at)}`} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title={`Orders (${orders.length})`}><Table head={["Order", "Date", "Status", "Payment", "Total"]}>{orders.map((o) => <tr key={o.id}><td className="px-4 py-2"><Link className="underline" href={`/admin/orders/${o.id}`}>{o.order_number}</Link></td><td className="px-4 text-xs">{dateTimeFmt(o.created_at)}</td><td className="px-4"><Pill v={o.status} /></td><td className="px-4"><Pill v={o.payment_status} /></td><td className="px-4">{bdt(o.total)}</td></tr>)}</Table></Card>
          <Card title="Support history">{support.length ? <ul className="text-sm">{support.map((s, i) => <li key={i}>{dateFmt(s.created_at)} · {s.subject} · <Pill v={s.status} /></li>)}</ul> : <p className="text-sm text-espresso-soft">None.</p>}</Card>
          <Card title="Addresses">{addresses.map((a) => <p key={a.id} className="text-sm">{a.label}: {a.address_line}, {a.area}, {a.district} · {a.phone}</p>)}</Card>
        </div>
        <div className="space-y-6">
          <Card title="Privilege"><p className="text-sm">Tier <b className="capitalize">{c.membership_tier}</b> · {c.loyalty_points} pts · lifetime {bdt(c.lifetime_spend)}</p><ul className="mt-3 space-y-1 text-xs">{loyalty.map((l) => <li key={l.id}>{dateFmt(l.created_at)} · {l.points > 0 ? "+" : ""}{l.points} · {l.note ?? l.reason}</li>)}</ul></Card>
          {me?.role === "admin" && (
            <Card title="Account controls">
              <AdminForm action={updateCustomerAction} submit="Save">
                <input type="hidden" name="id" value={c.user_id} />
                <F label="Role"><Sel name="role" defaultValue={c.role}><option value="customer">Customer</option><option value="staff">Staff</option><option value="admin">Admin</option></Sel></F>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={c.is_active} /> Account active</label>
                <F label="Adjust points (+/−)"><In name="points_change" type="number" /></F><F label="Reason"><In name="points_note" placeholder="Birthday bonus, goodwill…" /></F>
              </AdminForm>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
