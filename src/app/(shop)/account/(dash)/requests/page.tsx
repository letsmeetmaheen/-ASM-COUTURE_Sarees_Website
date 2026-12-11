import Link from "next/link";
import { requireUser } from "@/server/auth";
import { sql } from "@/lib/db";
import { bdt, dateFmt } from "@/lib/format";
export default async function Requests() {
  const user = await requireUser("/account/requests");
  const rows = await sql`select * from custom_orders where user_id = ${user.id} or email = ${user.email} order by created_at desc`;
  return (
    <div><h1 className="mb-8 text-5xl text-burgundy">Design requests</h1>
      {rows.length === 0 ? <p className="text-espresso-soft">No requests yet. <Link className="underline" href="/design-your-elegance">Design your saree</Link>.</p> :
        <ul className="space-y-4">{rows.map((r) => <li key={r.id} className="card p-6"><div className="flex justify-between"><p className="font-serif text-2xl text-burgundy">{r.request_number}</p><span className="badge bg-beige">{r.status.replace("_", " ")}</span></div><p className="mt-1 text-sm text-espresso-soft">{dateFmt(r.created_at)} · {r.fabric} · {r.base_color}{r.occasion ? ` · ${r.occasion}` : ""}</p>{r.quoted_amount && <p className="mt-3">Quotation: <b>{bdt(r.quoted_amount)}</b></p>}{r.admin_response && <p className="mt-3 border-l-2 border-gold pl-4 text-sm">{r.admin_response}</p>}</li>)}</ul>}
    </div>
  );
}
