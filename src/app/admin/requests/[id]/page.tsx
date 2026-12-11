import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { bdt, dateFmt, dateTimeFmt } from "@/lib/format";
import { updateCustomRequestAction } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/AdminForm";
import { Card, F, In, PageHead, Pill, Sel, Ta } from "@/components/admin/ui";
export default async function Request({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [r] = await sql`select * from custom_orders where id = ${id}`;
  if (!r) notFound();
  const spec: [string, string | null][] = [["Fabric", r.fabric], ["Colour", r.base_color], ["Border", r.border_style], ["Embroidery / motif", r.embroidery], ["Pallu", r.pallu_design], ["Blouse", r.blouse_design], ["Occasion", r.occasion], ["Budget", `${r.budget_min ? bdt(r.budget_min) : "—"} – ${r.budget_max ? bdt(r.budget_max) : "—"}`], ["Needed by", r.needed_by ? dateFmt(r.needed_by) : null]];
  return (
    <div className="space-y-6">
      <PageHead title={r.request_number} sub={`Received ${dateTimeFmt(r.created_at)}`} actions={<Pill v={r.status} />} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Specification"><dl className="grid grid-cols-[160px_1fr] gap-y-2 text-sm">{spec.map(([k, v]) => <div key={k} className="contents"><dt className="text-espresso-soft">{k}</dt><dd>{v ?? "—"}</dd></div>)}</dl>{r.instructions && <p className="mt-4 whitespace-pre-line border-l-2 border-gold pl-4 text-sm">{r.instructions}</p>}</Card>
          <Card title={`Reference images (${r.reference_images.length})`}>{r.reference_images.length ? <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{r.reference_images.map((u: string) => <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt="Reference" className="aspect-square w-full object-cover" /></a>)}</div> : <p className="text-sm text-espresso-soft">None uploaded.</p>}</Card>
        </div>
        <div className="space-y-6">
          <Card title="Client"><p className="text-sm">{r.full_name}<br /><a className="underline" href={`tel:${r.phone}`}>{r.phone}</a><br /><a className="underline" href={`mailto:${r.email}`}>{r.email}</a></p><a className="mt-3 inline-block text-sm underline" href={`https://wa.me/${r.phone.replace(/\D/g, "").replace(/^0/, "880")}`} target="_blank" rel="noopener noreferrer">WhatsApp client</a></Card>
          <Card title="Respond & quote">
            <AdminForm action={updateCustomRequestAction} submit="Save">
              <input type="hidden" name="id" value={r.id} />
              <F label="Status"><Sel name="status" defaultValue={r.status}>{["new", "reviewing", "quoted", "accepted", "in_production", "completed", "declined", "cancelled"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</Sel></F>
              <F label="Quotation (৳)"><In name="quoted_amount" type="number" defaultValue={r.quoted_amount ?? ""} /></F>
              <F label="Message to client"><Ta name="admin_response" rows={5} defaultValue={r.admin_response ?? ""} /></F>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="notify" defaultChecked /> Email & notify the client</label>
            </AdminForm>
          </Card>
        </div>
      </div>
    </div>
  );
}
