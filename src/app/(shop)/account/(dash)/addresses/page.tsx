import { requireUser } from "@/server/auth";
import { sql } from "@/lib/db";
import { AddressBook } from "@/components/shop/AccountForms";
export default async function Addresses() {
  const user = await requireUser("/account/addresses");
  const rows = await sql`select * from addresses where user_id = ${user.id} order by is_default desc, created_at`;
  return <div><h1 className="mb-8 text-5xl text-burgundy">Addresses</h1><AddressBook addresses={rows as any} /></div>;
}
