import { sql } from "@/lib/db";
import { requireAdmin } from "@/server/auth";
import { dateTimeFmt } from "@/lib/format";
import { PageHead, Table } from "@/components/admin/ui";
export default async function Audit() {
  await requireAdmin();
  const rows = await sql`select a.*, p.full_name from audit_logs a left join profiles p on p.user_id = a.actor_id order by a.created_at desc limit 200`;
  return (<div><PageHead title="Audit log" sub="Every administrative change, newest first." />
    <Table head={["When", "Who", "Action", "Entity", "Details"]}>{rows.map((r) => <tr key={r.id}><td className="px-4 py-2 text-xs">{dateTimeFmt(r.created_at)}</td><td className="px-4">{r.full_name ?? "System"}</td><td className="px-4 font-mono text-xs">{r.action}</td><td className="px-4 text-xs">{r.entity} {r.entity_id?.slice(0, 8)}</td><td className="px-4 font-mono text-xs">{JSON.stringify(r.details).slice(0, 120)}</td></tr>)}</Table></div>);
}
