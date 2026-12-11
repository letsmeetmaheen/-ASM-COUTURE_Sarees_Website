import Link from "next/link";
import { sql } from "@/lib/db";
import { dateTimeFmt } from "@/lib/format";
import { replySupportAction, closeSupportAction } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/AdminForm";
import { Card, PageHead, Pill, Ta } from "@/components/admin/ui";
export default async function Support({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const { all } = await searchParams;
  const rows = await sql`select s.*, p.name product_name, p.slug from support_messages s left join products p on p.id = s.product_id ${all ? sql`` : sql`where s.status = 'open'`} order by s.created_at desc limit 100`;
  return (
    <div><PageHead title="Support inbox" sub="Contact form and “Ask about this saree” messages" actions={<a className="rounded border px-4 py-2 text-sm" href={all ? "/admin/support" : "/admin/support?all=1"}>{all ? "Open only" : "Show all"}</a>} />
      <div className="space-y-4">{rows.map((m) => (
        <Card key={m.id} title={m.subject} actions={<Pill v={m.status} />}>
          <p className="text-xs text-espresso-soft">{m.full_name} · {m.email}{m.phone ? ` · ${m.phone}` : ""} · {dateTimeFmt(m.created_at)}{m.product_name && <> · <Link className="underline" href={`/product/${m.slug}`}>{m.product_name}</Link></>}</p>
          <p className="mt-3 whitespace-pre-line text-sm">{m.message}</p>
          {m.admin_reply && <p className="mt-3 whitespace-pre-line border-l-2 border-gold pl-3 text-sm text-espresso-soft">{m.admin_reply}</p>}
          {m.status !== "closed" && <div className="mt-4 flex flex-wrap items-end gap-4"><AdminForm action={replySupportAction} submit="Send reply by email" className="flex-1 space-y-2"><input type="hidden" name="id" value={m.id} /><Ta name="reply" rows={3} placeholder="Write your reply…" /></AdminForm><form action={closeSupportAction.bind(null, m.id)}><button className="text-sm underline">Close</button></form></div>}
        </Card>
      ))}{rows.length === 0 && <p className="text-sm text-espresso-soft">Inbox zero.</p>}</div>
    </div>
  );
}
