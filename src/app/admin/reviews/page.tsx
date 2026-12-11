import Link from "next/link";
import { sql } from "@/lib/db";
import { dateFmt } from "@/lib/format";
import { moderateReviewAction } from "@/app/actions/admin";
import { Card, PageHead, Pill } from "@/components/admin/ui";
export default async function Reviews({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "pending" } = await searchParams;
  const rows = await sql`select r.*, p.name, p.slug, pr.full_name from reviews r join products p on p.id = r.product_id join profiles pr on pr.user_id = r.user_id where r.status = ${status} order by r.created_at desc limit 100`;
  return (
    <div><PageHead title="Reviews" sub="Only approved reviews appear on the site." actions={<div className="flex gap-2 text-sm">{["pending", "approved", "rejected"].map((s) => <Link key={s} href={`?status=${s}`} className={`rounded border px-3 py-1 ${s === status ? "bg-burgundy text-ivory" : ""}`}>{s}</Link>)}</div>} />
      <div className="space-y-3">{rows.map((r) => (
        <Card key={r.id}><div className="flex flex-wrap justify-between gap-2"><p><Link className="text-burgundy underline" href={`/product/${r.slug}`}>{r.name}</Link> · <span className="text-gold">{"★".repeat(r.rating)}</span> · {r.full_name}{r.is_verified_purchase && " · verified purchase"} · <span className="text-xs">{dateFmt(r.created_at)}</span></p><Pill v={r.status} /></div>
          {r.title && <p className="mt-2 font-medium">{r.title}</p>}<p className="mt-1 text-sm">{r.body}</p>
          <div className="mt-3 flex gap-4 text-sm">{r.status !== "approved" && <form action={moderateReviewAction.bind(null, r.id, "approved")}><button className="text-emerald-700 underline">Approve</button></form>}{r.status !== "rejected" && <form action={moderateReviewAction.bind(null, r.id, "rejected")}><button className="text-rose-700 underline">Reject</button></form>}</div></Card>
      ))}{rows.length === 0 && <p className="text-sm text-espresso-soft">No {status} reviews.</p>}</div>
    </div>
  );
}
