import { sql } from "@/lib/db";
import { dateFmt } from "@/lib/format";
import { PageHead, Pill, Table } from "@/components/admin/ui";
export default async function Newsletter() {
  const rows = await sql`select * from newsletter_subscribers order by created_at desc limit 500`;
  return (<div><PageHead title="Newsletter" sub={`${rows.filter((r) => r.status === "subscribed").length} subscribed`} actions={<a href="/api/admin/export/newsletter" className="rounded border border-burgundy px-4 py-2 text-sm text-burgundy">Export CSV</a>} />
    <Table head={["Email", "Language", "Status", "Since"]}>{rows.map((r) => <tr key={r.id}><td className="px-4 py-2">{r.email}</td><td className="px-4">{r.locale}</td><td className="px-4"><Pill v={r.status === "subscribed" ? "active" : "cancelled"} /></td><td className="px-4 text-xs">{dateFmt(r.created_at)}</td></tr>)}</Table></div>);
}
