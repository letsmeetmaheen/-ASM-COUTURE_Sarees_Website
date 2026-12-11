import Link from "next/link";
import { requireUser } from "@/server/auth";
import { sql } from "@/lib/db";
import { dateTimeFmt } from "@/lib/format";
import { MarkRead } from "@/components/shop/AccountForms";
export default async function Notifications() {
  const user = await requireUser("/account/notifications");
  const rows = await sql`select * from notifications where user_id = ${user.id} order by created_at desc limit 50`;
  return (
    <div><div className="mb-8 flex items-end justify-between"><h1 className="text-5xl text-burgundy">Notifications</h1><MarkRead /></div>
      <ul className="divide-y divide-beige border-y border-beige">{rows.map((n) => <li key={n.id} className={`py-4 ${n.read_at ? "opacity-60" : ""}`}><p className="font-serif text-lg text-burgundy">{!n.read_at && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-gold" />}{n.link ? <Link href={n.link}>{n.title}</Link> : n.title}</p><p className="text-sm">{n.body}</p><p className="text-xs text-espresso-soft">{dateTimeFmt(n.created_at)}</p></li>)}</ul>
      {rows.length === 0 && <p className="text-espresso-soft">Nothing here yet.</p>}
    </div>
  );
}
