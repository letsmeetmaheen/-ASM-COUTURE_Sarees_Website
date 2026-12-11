import Link from "next/link";
import { requireUser } from "@/server/auth";
import { sql } from "@/lib/db";
import { dateFmt } from "@/lib/format";
export default async function Reviews() {
  const user = await requireUser("/account/reviews");
  const [mine, toReview] = await Promise.all([
    sql`select r.*, p.name, p.slug from reviews r join products p on p.id = r.product_id where r.user_id = ${user.id} order by r.created_at desc`,
    sql`select distinct p.name, p.slug from order_items oi join orders o on o.id = oi.order_id join products p on p.id = oi.product_id where o.user_id = ${user.id} and o.status = 'delivered' and not exists (select 1 from reviews r where r.user_id = ${user.id} and r.product_id = p.id)`,
  ]);
  return (
    <div><h1 className="mb-8 text-5xl text-burgundy">Reviews</h1>
      {toReview.length > 0 && <div className="mb-10"><p className="eyebrow mb-3">Awaiting your review</p>{toReview.map((p) => <Link key={p.slug} href={`/product/${p.slug}#reviews`} className="mr-3 inline-block border border-beige-dark px-4 py-2 text-sm hover:border-gold">{p.name}</Link>)}</div>}
      {mine.length === 0 ? <p className="text-espresso-soft">You haven't written any reviews yet.</p> : <ul className="space-y-4">{mine.map((r) => <li key={r.id} className="card p-5"><Link href={`/product/${r.slug}`} className="font-serif text-xl text-burgundy">{r.name}</Link><p className="text-gold">{"★".repeat(r.rating)}</p><p className="mt-1 text-sm">{r.body}</p><p className="mt-2 text-xs text-espresso-soft">{dateFmt(r.created_at)} · {r.status === "approved" ? "Published" : r.status === "pending" ? "Awaiting approval" : "Not published"}</p></li>)}</ul>}
    </div>
  );
}
