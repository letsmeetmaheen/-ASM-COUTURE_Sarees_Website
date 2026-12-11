import Link from "next/link";
import { requireUser } from "@/server/auth";
import { sql } from "@/lib/db";
import { dateFmt } from "@/lib/format";
export default async function Appointments() {
  const user = await requireUser("/account/appointments");
  const rows = await sql`select * from appointments where user_id = ${user.id} or email = ${user.email} order by preferred_date desc`;
  return (
    <div><h1 className="mb-8 text-5xl text-burgundy">Appointments</h1>
      {rows.length === 0 ? <p className="text-espresso-soft">No appointments yet. <Link className="underline" href="/bridal#consultation">Book a consultation</Link>.</p> :
        <ul className="divide-y divide-beige border-y border-beige">{rows.map((a) => <li key={a.id} className="flex justify-between py-4 text-sm"><span>{dateFmt(a.preferred_date)} · {a.preferred_slot} · {a.appointment_type.replace(/_/g, " ")} ({a.mode === "video_call" ? "video" : "boutique"})</span><span className="badge bg-beige">{a.status}</span></li>)}</ul>}
    </div>
  );
}
