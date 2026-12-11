import Link from "next/link";
import { sql } from "@/lib/db";
import { bdt, dateFmt } from "@/lib/format";
import { PageHead, Pill, SearchBar, Table } from "@/components/admin/ui";
export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const rows = await sql`select u.id, u.email, u.role, u.is_active, u.created_at, p.full_name, p.phone, p.membership_tier, p.loyalty_points, p.lifetime_spend,
    (select count(*)::int from orders o where o.user_id = u.id) orders
    from users u join profiles p on p.user_id = u.id
    where (${q ?? null}::text is null or u.email ilike ${"%" + (q ?? "") + "%"} or p.full_name ilike ${"%" + (q ?? "") + "%"} or p.phone like ${"%" + (q ?? "") + "%"})
    order by u.created_at desc limit 200`;
  return (
    <div><PageHead title="Customers" sub={`${rows.length} shown`} /><SearchBar q={q} />
      <Table head={["Name", "Contact", "Tier", "Points", "Orders", "Lifetime", "Joined", "Role"]}>
        {rows.map((c) => <tr key={c.id} className="hover:bg-ivory-warm"><td className="px-4 py-2"><Link className="text-burgundy underline" href={`/admin/customers/${c.id}`}>{c.full_name}</Link>{!c.is_active && <span className="ml-2 text-xs text-rose-700">disabled</span>}</td><td className="px-4 text-xs">{c.email}<br />{c.phone}</td><td className="px-4 capitalize">{c.membership_tier}</td><td className="px-4">{c.loyalty_points}</td><td className="px-4">{c.orders}</td><td className="px-4">{bdt(c.lifetime_spend)}</td><td className="px-4 text-xs">{dateFmt(c.created_at)}</td><td className="px-4"><Pill v={c.role} /></td></tr>)}
      </Table>
    </div>
  );
}
