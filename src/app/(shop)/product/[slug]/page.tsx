import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProduct, relatedProducts, OCCASIONS } from "@/server/catalog";
import { getCurrentUser } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { sql } from "@/lib/db";
import { bdt, dateFmt } from "@/lib/format";
import { ProductExperience } from "@/components/shop/ProductExperience";
import { ProductCard } from "@/components/shop/ProductCard";
import { RecentlyViewed } from "@/components/shop/RecentlyViewed";
import { ReviewForm, AskForm } from "@/components/shop/ProductForms";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  return { title: p.meta_title ?? p.name, description: p.meta_description ?? p.short_description, alternates: { canonical: `/product/${p.slug}` }, openGraph: { title: p.name, description: p.short_description, images: p.images.slice(0, 1).map((i: any) => i.url) } };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const [user, related, settings] = await Promise.all([getCurrentUser(), relatedProducts(p.id, p.category_id), getSettings()]);
  const wished = user ? (await sql`select 1 from wishlists where user_id = ${user.id} and product_id = ${p.id}`).length > 0 : false;
  const avg = p.reviews.length ? p.reviews.reduce((s: number, r: any) => s + r.rating, 0) / p.reviews.length : null;
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku_base, description: p.short_description,
    image: p.images.slice(0, 4).map((i: any) => `${site}${i.url}`), brand: { "@type": "Brand", name: "ASMÉ COUTURE" }, material: p.fabric, category: p.category_name,
    offers: p.variants.map((v: any) => ({ "@type": "Offer", sku: v.sku, priceCurrency: "BDT", price: v.price, availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `${site}/product/${p.slug}`, itemCondition: "https://schema.org/NewCondition" })),
    ...(avg ? { aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: p.reviews.length } } : {}),
  };
  const delivery = settings.delivery;
  const details: [string, React.ReactNode][] = [
    ["Fabric & weave", <dl key="f" className="grid grid-cols-[130px_1fr] gap-y-2 text-sm"><dt className="text-espresso-soft">Fabric</dt><dd>{p.fabric}</dd><dt className="text-espresso-soft">Weave</dt><dd>{p.weave}</dd><dt className="text-espresso-soft">Origin / style</dt><dd>{p.origin}</dd><dt className="text-espresso-soft">Occasions</dt><dd>{p.occasions.map((o: string) => OCCASIONS[o] ?? o).join(", ")}</dd></dl>],
    ["Measurements", <dl key="m" className="grid grid-cols-[130px_1fr] gap-y-2 text-sm"><dt className="text-espresso-soft">Length</dt><dd>{p.length_m ? `${p.length_m} m (approx.)` : "—"}</dd><dt className="text-espresso-soft">Width</dt><dd>{p.width_m ? `${p.width_m} m (approx.)` : "—"}</dd>{p.weight_g && <><dt className="text-espresso-soft">Weight</dt><dd>{p.weight_g} g</dd></>}</dl>],
    ["Blouse", <p key="b" className="text-sm">{p.blouse_info} <Link className="underline" href="/guide">Blouse measurement guide →</Link></p>],
    ["Care", <p key="c" className="text-sm">{p.care_instructions}</p>],
    ["Delivery & returns", <div key="d" className="space-y-1 text-sm"><p>Inside Dhaka {bdt(delivery.inside_dhaka)} · Outside Dhaka {bdt(delivery.outside_dhaka)}{delivery.free_over ? ` · Free over ${bdt(delivery.free_over)}` : ""}.</p><p>Express (Dhaka) {bdt(delivery.express_inside_dhaka)}. Boutique pickup available.</p><p>{settings.returns?.policy}</p></div>],
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="container-x pt-8">
        <nav aria-label="Breadcrumb" className="mb-8 text-[11px] uppercase tracking-[0.18em] text-espresso-soft"><Link href="/shop">Shop</Link> / <Link href={`/collections/${p.category_slug}`}>{p.category_name}</Link> / <span className="text-burgundy">{p.name}</span></nav>
        <div className="mb-8 lg:hidden"><p className="eyebrow">{p.category_name}</p><h1 className="mt-2 text-5xl text-burgundy">{p.name}</h1></div>
        <ProductExperience product={{ id: p.id, name: p.name, slug: p.slug, compare_at_price: p.compare_at_price, video_url: p.video_url }} variants={p.variants} images={p.images} wished={wished} header={<><div className="flex flex-wrap gap-2">{p.is_limited && <span className="badge bg-burgundy text-gold-light">Limited · {p.limited_edition_size} made</span>}{p.is_new && <span className="badge bg-beige text-burgundy">New</span>}{p.is_bestseller && <span className="badge bg-gold/80">Bestseller</span>}</div>
            <p className="eyebrow mt-4">{p.category_name} · {p.weave}</p>
            <h1 className="mt-2 text-6xl leading-none text-burgundy">{p.name}</h1>
            {avg && <a href="#reviews" className="mt-3 inline-block text-sm text-gold-deep">{"★".repeat(Math.round(avg))} <span className="text-espresso-soft">({p.reviews.length})</span></a>}
            <p className="mt-5 font-serif text-xl italic leading-relaxed text-espresso-soft">{p.short_description}</p></>} />

        <section className="mt-24 grid gap-16 lg:grid-cols-12" aria-label="Details">
          <div className="lg:col-span-6">
            <p className="eyebrow">The story</p>
            <p className="mt-4 font-serif text-3xl leading-snug text-burgundy">{p.story}</p>
            <p className="mt-6 text-[16px] leading-[1.85] text-espresso-soft">{p.description}</p>
            {p.collections.length > 0 && <p className="mt-6 text-sm">Part of {p.collections.map((c: any, i: number) => <span key={c.slug}>{i > 0 && ", "}<Link className="underline" href={`/collections/${c.slug}`}>{c.name}</Link></span>)}</p>}
          </div>
          <div className="divide-y divide-beige border-y border-beige lg:col-span-6">
            {details.map(([title, body], i) => (
              <details key={title} open={i === 0} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between text-[12px] uppercase tracking-[0.2em]">{title}<span className="transition group-open:rotate-45">+</span></summary><div className="pt-4">{body}</div></details>
            ))}
          </div>
        </section>

        <section id="reviews" className="mt-24 grid gap-16 lg:grid-cols-12" aria-label="Reviews">
          <div className="lg:col-span-7">
            <p className="eyebrow">Reviews</p>
            <h2 className="mt-3 text-4xl text-burgundy">{p.reviews.length ? `${avg!.toFixed(1)} out of 5 · ${p.reviews.length} review${p.reviews.length > 1 ? "s" : ""}` : "No reviews yet"}</h2>
            <ul className="mt-8 divide-y divide-beige">
              {p.reviews.map((r: any, i: number) => (
                <li key={i} className="py-6"><p className="text-gold">{"★".repeat(r.rating)}<span className="text-beige-dark">{"★".repeat(5 - r.rating)}</span></p>{r.title && <p className="mt-2 font-serif text-xl text-burgundy">{r.title}</p>}<p className="mt-2 text-espresso-soft">{r.body}</p><p className="mt-3 text-xs uppercase tracking-[0.15em] text-espresso-soft">{r.full_name} · {dateFmt(r.created_at)}{r.is_verified_purchase && " · Verified purchase"}</p></li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-5">
            <h3 className="mb-5 font-serif text-2xl text-burgundy">Write a review</h3>
            {user ? <ReviewForm productId={p.id} /> : <p className="text-sm text-espresso-soft"><Link className="underline" href={`/account/login?next=/product/${p.slug}%23reviews`}>Sign in</Link> to share your thoughts.</p>}
          </div>
        </section>

        <section id="ask" className="mt-24 bg-ivory-warm p-8 sm:p-12" aria-label="Ask about this saree">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4"><p className="eyebrow">Personal styling</p><h2 className="mt-3 text-4xl text-burgundy">Ask about this saree</h2><p className="mt-4 text-espresso-soft">Our stylists can help with blouse tailoring, colour matching and availability.</p></div>
            <div className="lg:col-span-8"><AskForm productId={p.id} productName={p.name} defaults={user ? { name: user.full_name, email: user.email } : undefined} /></div>
          </div>
        </section>
      </div>
      {related.length > 0 && (
        <section className="container-x pt-24" aria-label="Related">
          <p className="eyebrow">You may also love</p><h2 className="mb-10 mt-3 text-4xl text-burgundy">Complete the edit</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}
      <RecentlyViewed exclude={p.id} />
    </>
  );
}
