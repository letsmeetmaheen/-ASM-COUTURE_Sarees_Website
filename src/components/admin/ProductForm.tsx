import { saveProductAction } from "@/app/actions/admin";
import { AdminForm } from "./AdminForm";
import { F, In, Sel, Ta } from "./ui";

export function ProductForm({ p, categories, collections, selected }: { p?: any; categories: { id: string; name: string }[]; collections: { id: string; name: string }[]; selected: string[] }) {
  const v = (k: string) => (p?.[k] ?? "") as string;
  return (
    <AdminForm action={saveProductAction} submit={p ? "Save product" : "Create product"} className="grid gap-4 md:grid-cols-6">
      {p && <input type="hidden" name="id" value={p.id} />}
      <F label="Name" className="md:col-span-3"><In name="name" defaultValue={v("name")} required /></F>
      <F label="URL slug" className="md:col-span-2"><In name="slug" defaultValue={v("slug")} required pattern="[a-z0-9-]+" /></F>
      <F label="SKU base"><In name="sku_base" defaultValue={v("sku_base")} required /></F>
      <F label="Category" className="md:col-span-2"><Sel name="category_id" defaultValue={v("category_id")} required><option value="">Choose…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Sel></F>
      <F label="Status"><Sel name="status" defaultValue={v("status") || "draft"}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></Sel></F>
      <F label="Price (৳)"><In name="base_price" type="number" step="1" min="1" defaultValue={v("base_price")} required /></F>
      <F label="Compare-at (৳)"><In name="compare_at_price" type="number" step="1" defaultValue={v("compare_at_price")} /></F>
      <F label="Limited run size"><In name="limited_edition_size" type="number" defaultValue={v("limited_edition_size")} /></F>
      <F label="Fabric" className="md:col-span-2"><In name="fabric" defaultValue={v("fabric")} required /></F>
      <F label="Weave" className="md:col-span-2"><In name="weave" defaultValue={v("weave")} /></F>
      <F label="Origin / style (avoid unverified claims)" className="md:col-span-2"><In name="origin" defaultValue={v("origin")} /></F>
      <F label="Occasions (comma-separated slugs)" className="md:col-span-3"><In name="occasions" defaultValue={(p?.occasions ?? []).join(", ")} placeholder="bridal, wedding-guest, evening" /></F>
      <F label="Length (m)"><In name="length_m" type="number" step="0.01" defaultValue={v("length_m")} /></F>
      <F label="Width (m)"><In name="width_m" type="number" step="0.01" defaultValue={v("width_m")} /></F>
      <F label="Weight (g)"><In name="weight_g" type="number" defaultValue={v("weight_g")} /></F>
      <F label="Short description" className="md:col-span-6"><In name="short_description" defaultValue={v("short_description")} maxLength={300} /></F>
      <F label="Story" className="md:col-span-3"><Ta name="story" rows={4} defaultValue={v("story")} /></F>
      <F label="Description" className="md:col-span-3"><Ta name="description" rows={4} defaultValue={v("description")} /></F>
      <F label="Blouse information" className="md:col-span-3"><Ta name="blouse_info" rows={2} defaultValue={v("blouse_info")} /></F>
      <F label="Care instructions" className="md:col-span-3"><Ta name="care_instructions" rows={2} defaultValue={v("care_instructions")} /></F>
      <F label="Video URL" className="md:col-span-3"><In name="video_url" defaultValue={v("video_url")} placeholder="https://… (or upload)" /></F>
      <F label="…or upload video (MP4/WebM, ≤50 MB)" className="md:col-span-3"><input type="file" name="video_file" accept="video/mp4,video/webm" className="text-sm" /></F>
      <F label="SEO title" className="md:col-span-3"><In name="meta_title" defaultValue={v("meta_title")} /></F>
      <F label="SEO description" className="md:col-span-3"><In name="meta_description" defaultValue={v("meta_description")} /></F>
      <fieldset className="md:col-span-6"><legend className="mb-1 text-[11px] uppercase tracking-wider text-espresso-soft">Flags</legend><div className="flex flex-wrap gap-5 text-sm">{[["is_new", "New arrival"], ["is_bestseller", "Bestseller"], ["is_limited", "Limited edition"], ["is_featured", "Featured / signature"], ["blouse_included", "Blouse piece included"]].map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" name={k} defaultChecked={!!p?.[k]} />{l}</label>)}</div></fieldset>
      <fieldset className="md:col-span-6"><legend className="mb-1 text-[11px] uppercase tracking-wider text-espresso-soft">Collections</legend><div className="flex flex-wrap gap-5 text-sm">{collections.map((c) => <label key={c.id} className="flex items-center gap-2"><input type="checkbox" name="collections" value={c.id} defaultChecked={selected.includes(c.id)} />{c.name}</label>)}</div></fieldset>
    </AdminForm>
  );
}
