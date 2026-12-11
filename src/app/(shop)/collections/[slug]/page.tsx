import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCategories, getCollections } from "@/server/catalog";
import { ProductGrid, parseParams } from "@/components/shop/ProductGrid";
import { Reveal } from "@/components/shop/Reveal";

async function find(slug: string) {
  const [cats, cols] = await Promise.all([getCategories(), getCollections()]);
  const cat = cats.find((c) => c.slug === slug);
  if (cat) return { kind: "category" as const, ...cat };
  const col = cols.find((c) => c.slug === slug);
  return col ? { kind: "collection" as const, ...col } : null;
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await find((await params).slug);
  return c ? { title: c.name, description: c.description?.slice(0, 160), openGraph: { images: [c.image_url] } } : {};
}
export default async function CollectionPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const c = await find(slug);
  if (!c) notFound();
  const p = { ...parseParams(sp), [c.kind]: slug };
  return (
    <>
      <section className="relative h-[62vh] min-h-[420px] overflow-hidden">
        <img src={c.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-burgundy-deep/90 via-burgundy-deep/30 to-transparent" />
        <div className="container-x relative flex h-full flex-col justify-end pb-14 text-ivory">
          <Reveal><p className="eyebrow text-gold-light">{c.kind === "category" ? "The Weave" : "The Collection"} · {c.name_bn}</p>
            <h1 className="mt-3 text-6xl sm:text-8xl">{c.name}</h1><p className="mt-3 font-serif text-2xl italic text-gold-light">{c.tagline}</p></Reveal>
        </div>
      </section>
      <section className="container-x py-14">
        <Reveal className="mb-16 max-w-3xl"><p className="font-serif text-2xl leading-relaxed text-espresso">{c.description}</p></Reveal>
        <ProductGrid params={p} sp={sp} basePath={`/collections/${slug}`} hidden={[c.kind]} />
      </section>
    </>
  );
}
