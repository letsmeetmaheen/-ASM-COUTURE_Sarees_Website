import { sql } from "@/lib/db";
import { dateFmt } from "@/lib/format";
import { updateAppointmentAction } from "@/app/actions/admin";
import { PageHead, Pill, Table, inputCls } from "@/components/admin/ui";
export default async function Appointments({ searchParams }: { searchParams: Promise<{ past?: string }> }) {
  const { past } = await searchParams;
  const rows = await sql`select * from appointments where ${past ? sql`preferred_date < current_date` : sql`preferred_date >= current_date - 1`} order by preferred_date ${past ? sql`desc` : sql`asc`}, preferred_slot limit 200`;
  return (
    <div><PageHead title="Appointments" sub={past ? "Past appointments" : "Upcoming appointments"} actions={<a href={past ? "/admin/appointments" : "/admin/appointments?past=1"} className="rounded border px-4 py-2 text-sm">{past ? "Upcoming" : "Past"}</a>} />
      <Table head={["Date", "Time", "Type", "Client", "Where", "Wedding", "Notes", "Status / update"]}>
        {rows.map((a) => <tr key={a.id} className="align-top"><td className="px-4 py-2">{dateFmt(a.preferred_date)}</td><td className="px-4">{a.preferred_slot}</td><td className="px-4 capitalize">{a.appointment_type.replace(/_/g, " ")}</td><td className="px-4">{a.full_name}<br /><span className="text-xs">{a.phone}<br />{a.email}</span></td><td className="px-4">{a.mode === "video_call" ? "Video" : "Boutique"}</td><td className="px-4 text-xs">{a.wedding_date ? dateFmt(a.wedding_date) : "—"}</td><td className="max-w-[220px] px-4 text-xs">{a.notes}</td>
          <td className="px-4 py-2"><Pill v={a.status} /><form action={updateAppointmentAction} className="mt-2 flex flex-col gap-1"><input type="hidden" name="id" value={a.id} /><select name="status" defaultValue={a.status} className={inputCls}>{["requested", "confirmed", "completed", "cancelled", "no_show"].map((s) => <option key={s}>{s}</option>)}</select><input name="admin_note" defaultValue={a.admin_note ?? ""} placeholder="Internal note" className={inputCls} /><button className="rounded bg-burgundy px-2 py-1 text-xs text-ivory">Update</button></form></td></tr>)}
      </Table>
      {rows.length === 0 && <p className="mt-4 text-sm text-espresso-soft">No appointments.</p>}
    </div>
  );
}
