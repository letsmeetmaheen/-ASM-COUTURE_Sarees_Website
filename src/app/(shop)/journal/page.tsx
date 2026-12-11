import type { Metadata } from "next";
import Link from "next/link";
import { getPosts } from "@/server/catalog";
import { dateFmt } from "@/lib/format";
import { Reveal } from "@/components/shop/Reveal";
export const metadata: Metadata = { title: "Journal & Lookbook", description: "Saree styling guides, bridal inspiration, fabric education and care guides from ASMÉ COUTURE." };
const SECTIONS: Record<string, string> = { journal: "Styling", lookbook: "Lookbook", care: "Saree care", bridal: "Bridal", fabric: "Fabric education" };
export default async function Journal({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const { section } = await searchParams;
  const posts = await getPosts(section && SECTIONS[section] ? section : undefined, 30);
  const [lead, ...rest] = posts;
  return (
    <div className="container-x pt-14">
      <p className="eyebrow">Fashion editorial</p><h1 className="mt-3 text-6xl text-burgundy sm:text-8xl">The <span className="italic">Journal</span></h1>
      <nav className="my-10 flex flex-wrap gap-3 text-[12px] uppercase tracking-[0.2em]" aria-label="Sections"><Link href="/journal" className={!section ? "text-burgundy underline" : ""}>All</Link>{Object.entries(SECTIONS).map(([k, v]) => <Link key={k} href={`/journal?section=${k}`} className={section === k ? "text-burgundy underline" : ""}>{v}</Link>)}</nav>
      {!lead ? <p className="text-espresso-soft">New stories are on their way.</p> : (
        <>
          <Link href={`/journal/${lead.slug}`} className="group grid gap-8 lg:grid-cols-2"><div className="overflow-hidden"><img src={lead.cover_url} alt="" className="aspect-[3/2] w-full object-cover transition duration-[1.4s] group-hover:scale-105" /></div><div className="self-center"><p className="eyebrow">{SECTIONS[lead.section]} · {dateFmt(lead.published_at)}</p><h2 className="mt-3 text-5xl text-burgundy">{lead.title}</h2><p className="mt-4 text-lg text-espresso-soft">{lead.excerpt}</p></div></Link>
          <div className="mt-20 grid gap-10 md:grid-cols-3">{rest.map((p, i) => <Reveal key={p.slug} delay={(i % 3) * 0.06}><Link href={`/journal/${p.slug}`} className="group block"><div className="overflow-hidden"><img src={p.cover_url} alt="" loading="lazy" className="aspect-[3/2] w-full object-cover transition duration-[1.4s] group-hover:scale-105" /></div><p className="eyebrow mt-4">{SECTIONS[p.section]}</p><h3 className="mt-2 font-serif text-2xl text-burgundy">{p.title}</h3><p className="mt-2 text-sm text-espresso-soft">{p.excerpt}</p></Link></Reveal>)}</div>
        </>
      )}
    </div>
  );
}
