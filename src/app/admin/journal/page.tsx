import Link from "next/link";
import { sql } from "@/lib/db";
import { dateFmt } from "@/lib/format";
import { PageHead, Pill, Table } from "@/components/admin/ui";
export default async function Journal() {
  const rows = await sql`select id, slug, title, section, status, published_at, updated_at from blog_posts order by updated_at desc`;
  return (
    <div><PageHead title="Journal & lookbook" actions={<Link href="/admin/journal/new" className="rounded bg-burgundy px-4 py-2 text-sm text-ivory">New article</Link>} />
      <Table head={["Title", "Section", "Status", "Published", "Updated"]}>{rows.map((p) => <tr key={p.id}><td className="px-4 py-2"><Link className="text-burgundy underline" href={`/admin/journal/${p.id}`}>{p.title}</Link></td><td className="px-4">{p.section}</td><td className="px-4"><Pill v={p.status} /></td><td className="px-4 text-xs">{p.published_at ? dateFmt(p.published_at) : "—"}</td><td className="px-4 text-xs">{dateFmt(p.updated_at)}</td></tr>)}</Table>
    </div>
  );
}
