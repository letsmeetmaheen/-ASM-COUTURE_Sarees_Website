import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/server/settings";
import { Reveal, RevealImage } from "@/components/shop/Reveal";
import { getCategories } from "@/server/catalog";

export const metadata: Metadata = { title: "Our Story", description: "ASMÉ COUTURE — a Bangladeshi saree house devoted to craft, honest description and timeless elegance." };
export default async function About() {
  const [s, cats] = await Promise.all([getSettings(), getCategories()]);
  const a = s.about ?? {};
  return (
    <>
      <section className="container-x pb-16 pt-20 text-center"><Reveal><p className="eyebrow">Our Story</p><h1 className="mx-auto mt-5 max-w-5xl text-6xl leading-[1.02] text-burgundy sm:text-8xl">The saree is not the past. <span className="italic">It is a living art.</span></h1></Reveal></section>
      <RevealImage src="/art/site/hero.svg" alt="" className="h-[60vh] min-h-[380px]" />
      <section className="container-x grid gap-16 py-24 lg:grid-cols-12">
        <Reveal className="lg:col-span-5"><p className="eyebrow">Philosophy</p><p className="mt-5 font-serif text-3xl leading-snug text-burgundy">{a.intro}</p></Reveal>
        <Reveal delay={0.1} className="space-y-6 text-[17px] leading-[1.9] text-espresso-soft lg:col-span-6 lg:col-start-7"><p>{a.philosophy}</p><p>{a.craft}</p></Reveal>
      </section>
      <section className="bg-burgundy-deep py-24 text-ivory"><div className="container-x"><Reveal><p className="eyebrow text-gold-light">What we stand for</p></Reveal><div className="mt-10 grid gap-10 md:grid-cols-4">{(a.values ?? []).map((v: string, i: number) => <Reveal key={v} delay={i * 0.08} className="border-t border-gold/50 pt-6"><p className="font-serif text-5xl text-gold">0{i + 1}</p><p className="mt-4 font-serif text-3xl">{v}</p></Reveal>)}</div></div></section>
      <section className="container-x py-24"><Reveal className="mb-12"><p className="eyebrow">Fabric education</p><h2 className="mt-3 text-5xl text-burgundy">Know your weave</h2></Reveal>
        <div className="grid gap-x-10 gap-y-12 md:grid-cols-2">{cats.map((c, i) => <Reveal key={c.slug} delay={(i % 2) * 0.06} className="flex gap-6"><img src={c.image_url} alt="" loading="lazy" className="h-36 w-28 shrink-0 object-cover" /><div><h3 className="font-serif text-2xl text-burgundy">{c.name} <span className="text-base text-espresso-soft">{c.name_bn}</span></h3><p className="mt-2 text-sm leading-relaxed text-espresso-soft">{c.description}</p><Link href={`/collections/${c.slug}`} className="mt-3 inline-block text-[11px] uppercase tracking-[0.2em] text-burgundy underline">Shop {c.name}</Link></div></Reveal>)}</div>
      </section>
      <section className="container-x pb-10 text-center"><Reveal><p className="mx-auto max-w-2xl font-serif text-2xl italic text-espresso-soft">Artisan profiles and behind-the-scenes stories will be published in the Journal as we document each partnership.</p><Link href="/journal" className="btn-outline mt-8">Read the Journal</Link></Reveal></section>
    </>
  );
}
