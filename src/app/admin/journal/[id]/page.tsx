import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/server/auth";
import { savePostAction, deletePostAction } from "@/app/actions/admin";
import { AdminForm, ConfirmButton } from "@/components/admin/AdminForm";
import { Card, F, In, PageHead, Sel, Ta } from "@/components/admin/ui";
export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [p] = isNew ? [null] : await sql`select * from blog_posts where id = ${id}`;
  if (!isNew && !p) notFound();
  return (
    <div><PageHead title={isNew ? "New article" : p!.title} actions={!isNew && <div className="flex items-center gap-4">{p!.status === "published" && <Link className="text-sm underline" target="_blank" href={`/journal/${p!.slug}`}>View</Link>}<ConfirmButton action={deletePostAction.bind(null, id)} label="Delete" confirmText="Delete this article?" /></div>} />
      <Card><AdminForm action={savePostAction} submit={isNew ? "Create" : "Save"} className="grid gap-4 md:grid-cols-4">
        {!isNew && <input type="hidden" name="id" value={id} />}<input type="hidden" name="cover_url" value={p?.cover_url ?? ""} />
        <F label="Title" className="md:col-span-2"><In name="title" defaultValue={p?.title} required /></F>
        <F label="Slug"><In name="slug" defaultValue={p?.slug} required /></F>
        <F label="Section"><Sel name="section" defaultValue={p?.section ?? "journal"}>{["journal", "lookbook", "care", "bridal", "fabric"].map((s) => <option key={s}>{s}</option>)}</Sel></F>
        <F label="Excerpt" className="md:col-span-4"><In name="excerpt" defaultValue={p?.excerpt ?? ""} /></F>
        <F label="Body — blank line between paragraphs, ## for headings, - for lists, **bold**" className="md:col-span-4"><Ta name="body" rows={18} defaultValue={p?.body ?? ""} required className="font-mono" /></F>
        <F label="Author"><In name="author" defaultValue={p?.author ?? "ASMÉ Atelier"} /></F>
        <F label="Status"><Sel name="status" defaultValue={p?.status ?? "draft"}><option value="draft">Draft</option><option value="published">Published</option></Sel></F>
        <F label="Cover image" className="md:col-span-2"><input type="file" name="cover_file" accept="image/*" className="text-sm" />{p?.cover_url && <img src={p.cover_url} alt="" className="mt-2 h-20" />}</F>
      </AdminForm></Card>
    </div>
  );
}
