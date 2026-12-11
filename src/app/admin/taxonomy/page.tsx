import { sql } from "@/lib/db";
import { requireAdmin } from "@/server/auth";
import { saveTaxonomyAction } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/AdminForm";
import { Card, F, In, PageHead, Ta } from "@/components/admin/ui";

function Fields({ table, r }: { table: string; r?: any }) {
  return (<>
    <input type="hidden" name="table" value={table} />{r && <input type="hidden" name="id" value={r.id} />}<input type="hidden" name="image_url" value={r?.image_url ?? ""} />
    <F label="Name"><In name="name" defaultValue={r?.name} required /></F><F label="Bangla name"><In name="name_bn" defaultValue={r?.name_bn ?? ""} /></F>
    <F label="Slug"><In name="slug" defaultValue={r?.slug} required /></F><F label="Sort"><In name="sort_order" type="number" defaultValue={r?.sort_order ?? 0} /></F>
    <F label="Tagline" className="md:col-span-2"><In name="tagline" defaultValue={r?.tagline ?? ""} /></F>
    <F label="Introduction" className="md:col-span-2"><Ta name="description" rows={3} defaultValue={r?.description ?? ""} /></F>
    <F label="Image (replace)"><input type="file" name="image_file" accept="image/*" className="text-sm" /></F>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={r?.is_active ?? true} /> Visible</label>
  </>);
}
export default async function Taxonomy() {
  await requireAdmin();
  const [cats, cols] = await Promise.all([sql`select * from categories order by sort_order`, sql`select * from collections order by sort_order`]);
  return (
    <div className="space-y-8"><PageHead title="Categories & collections" sub="Weaves (categories) and curated collections shown across the store." />
      {([["categories", "Saree types / weaves", cats], ["collections", "Collections", cols]] as const).map(([t, label, rows]) => (
        <section key={t}><h2 className="mb-3 font-serif text-2xl text-burgundy">{label}</h2>
          <div className="grid gap-4 xl:grid-cols-2">{rows.map((r) => <Card key={r.id}><div className="flex gap-4"><img src={r.image_url} alt="" className="h-28 w-24 shrink-0 object-cover" /><AdminForm action={saveTaxonomyAction} submit="Save" className="grid flex-1 gap-2 md:grid-cols-2"><Fields table={t} r={r} /></AdminForm></div></Card>)}</div>
          <details className="mt-3"><summary className="cursor-pointer text-sm text-burgundy underline">Add to {label.toLowerCase()}</summary><Card className="mt-2"><AdminForm action={saveTaxonomyAction} submit="Create" className="grid gap-2 md:grid-cols-2"><Fields table={t} /></AdminForm></Card></details>
        </section>
      ))}
    </div>
  );
}
