import Link from "next/link";
import type { Metadata } from "next";
import { getCategories, getCollections } from "@/server/catalog";
import { Reveal } from "@/components/shop/Reveal";

export const metadata: Metadata = { title: "Collections", description: "Explore ASMÉ COUTURE saree collections by weave and occasion." };

export default async function Collections() {
  const [cats, cols] = await Promise.all([getCategories(), getCollections()]);
  return (
    <div className="container-x pt-14">
      <p className="eyebrow">Collections</p>
      <h1 className="mt-3 max-w-3xl text-5xl text-burgundy sm:text-7xl">Seventeen ways to <span className="italic">be elegant.</span></h1>
      <h2 className="mb-8 mt-20 text-3xl text-burgundy">By occasion & edit</h2>
      <div className="grid gap-6 md:grid-cols-2">
        {cols.map((c, i) => (
          <Reveal key={c.slug} delay={(i % 2) * 0.08}>
            <Link href={`/collections/${c.slug}`} className="group relative block overflow-hidden">
              <img src={c.image_url} alt="" loading="lazy" className="aspect-[2/1] w-full object-cover transition duration-[1.6s] ease-silk group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-r from-espresso/80 to-transparent" />
              <div className="absolute inset-y-0 left-0 flex max-w-sm flex-col justify-center p-8 text-ivory"><p className="text-[10px] uppercase tracking-[0.25em] text-gold-light">{c.product_count} pieces</p><h3 className="mt-1 font-serif text-4xl">{c.name}</h3><p className="mt-2 text-sm text-ivory/80">{c.tagline}</p><span className="mt-4 text-[11px] uppercase tracking-[0.22em] text-gold-light">Explore collection →</span></div>
            </Link>
          </Reveal>
        ))}
      </div>
      <h2 className="mb-8 mt-20 text-3xl text-burgundy">By weave</h2>
      <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-5">
        {cats.map((c, i) => (
          <Reveal key={c.slug} delay={(i % 5) * 0.05}>
            <Link href={`/collections/${c.slug}`} className="group block">
              <div className="overflow-hidden"><img src={c.image_url} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover transition duration-[1.4s] ease-silk group-hover:scale-105" /></div>
              <h3 className="mt-3 font-serif text-2xl text-burgundy">{c.name}</h3><p className="text-xs text-espresso-soft">{c.name_bn} · {c.product_count} pieces</p>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
