import Link from "next/link";
import { sql } from "@/lib/db";
import { bdt, dateFmt } from "@/lib/format";
import { PageHead, Pill, Table, inputCls } from "@/components/admin/ui";
export default async function Requests({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const rows = await sql`select * from custom_orders where (${status || null}::text is null or status = ${status || null}) order by created_at desc limit 200`;
  return (
    <div><PageHead title="Design requests" sub="Custom saree requests from Design Your Elegance" />
      <form className="mb-4 flex gap-2"><select name="status" defaultValue={status ?? ""} className={`${inputCls} max-w-[200px]`}><option value="">All</option>{["new", "reviewing", "quoted", "accepted", "in_production", "completed", "declined"].map((s) => <option key={s}>{s}</option>)}</select><button className="rounded border border-burgundy px-4 text-sm text-burgundy">Filter</button></form>
      <Table head={["Request", "Received", "Client", "Fabric / colour", "Budget", "Needed by", "Refs", "Status"]}>
        {rows.map((r) => <tr key={r.id} className="hover:bg-ivory-warm"><td className="px-4 py-2"><Link className="text-burgundy underline" href={`/admin/requests/${r.id}`}>{r.request_number}</Link></td><td className="px-4 text-xs">{dateFmt(r.created_at)}</td><td className="px-4">{r.full_name}<br /><span className="text-xs">{r.phone}</span></td><td className="px-4 text-xs">{r.fabric}<br />{r.base_color}</td><td className="px-4 text-xs">{r.budget_min ? bdt(r.budget_min) : "—"} – {r.budget_max ? bdt(r.budget_max) : "—"}</td><td className="px-4 text-xs">{r.needed_by ? dateFmt(r.needed_by) : "—"}</td><td className="px-4">{r.reference_images.length}</td><td className="px-4"><Pill v={r.status} /></td></tr>)}
      </Table>
    </div>
  );
}
