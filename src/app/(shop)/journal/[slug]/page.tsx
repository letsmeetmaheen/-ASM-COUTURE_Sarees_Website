import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "@/lib/db";
import { dateFmt } from "@/lib/format";
import { Markdown } from "@/components/shop/Markdown";
async function get(slug: string) { const [p] = await sql`select * from blog_posts where slug = ${slug} and status = 'published'`; return p; }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const p = await get((await params).slug); return p ? { title: p.title, description: p.excerpt, openGraph: { type: "article", images: p.cover_url ? [p.cover_url] : [] } } : {}; }
export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const p = await get((await params).slug);
  if (!p) notFound();
  return (
    <article className="pt-14">
      <header className="container-x max-w-3xl text-center"><p className="eyebrow">{p.section} · {dateFmt(p.published_at)} · {p.author}</p><h1 className="mt-4 text-5xl leading-tight text-burgundy sm:text-7xl">{p.title}</h1>{p.excerpt && <p className="mt-6 font-serif text-2xl italic text-espresso-soft">{p.excerpt}</p>}</header>
      {p.cover_url && <img src={p.cover_url} alt="" className="mx-auto my-14 aspect-[2/1] w-full max-w-6xl object-cover" />}
      <div className="container-x max-w-2xl"><Markdown text={p.body} /><Link href="/journal" className="btn-outline mt-10">← Back to the Journal</Link></div>
    </article>
  );
}
