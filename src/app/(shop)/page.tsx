import Link from "next/link";
import { Hero } from "@/components/shop/Hero";
import { Intro } from "@/components/shop/Intro";
import { ProductCard } from "@/components/shop/ProductCard";
import { SectionHead } from "@/components/shop/Section";
import { Reveal, RevealImage } from "@/components/shop/Reveal";
import { FabricStudio } from "@/components/shop/FabricStudio";
import { Newsletter } from "@/components/shop/Newsletter";
import { getCategories, productsBy, getApprovedReviews, getPosts, getCollections } from "@/server/catalog";
import { getSettings } from "@/server/settings";
import { getCurrentUser } from "@/server/auth";
import { sql } from "@/lib/db";
import { bdt, dateFmt } from "@/lib/format";
import { sareeSVG, svgDataUri } from "@/lib/textile-art";

export default async function Home() {
  const [settings, cats, cols, newIn, best, featured, limited, reviews, posts, user] = await Promise.all([
    getSettings(), getCategories(), getCollections(), productsBy("new", 8), productsBy("bestseller", 4), productsBy("featured", 4), productsBy("limited", 3), getApprovedReviews(6), getPosts(undefined, 3), getCurrentUser(),
  ]);
  const wished = user ? new Set((await sql`select product_id from wishlists where user_id = ${user.id}`).map((r) => r.product_id as string)) : new Set<string>();
  const signature = featured[0];
  const [sig] = signature ? await sql`select story from products where id = ${signature.id}` : [];
  const weaveSteps = [
    ["01", "The yarn", "Cotton, silk or blends are chosen for count and twist — the hidden decisions that set how a saree will fall."],
    ["02", "The loom", "On a handloom, the weaver controls every pass of the shuttle. A complex Jamdani can take weeks to complete."],
    ["03", "The motif", "Supplementary threads are laid in by hand for each motif, row by row, so no two pieces are exactly alike."],
    ["04", "The atelier", "Before it reaches you, every saree is inspected for fall, edges and finish, and photographed true to colour."],
  ];
  return (
    <>
      <Intro />
      <Hero copy={settings.hero} feature={signature ? { name: signature.name, slug: signature.slug, image: signature.image! } : null} />

      {/* New arrivals */}
      <section className="container-x py-24" aria-label="New arrivals">
        <SectionHead eyebrow="Just arrived" title={<>New <span className="italic">Arrivals</span></>} href="/shop?flag=new" />
        <div className="no-scrollbar -mx-5 flex snap-x gap-6 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
          {newIn.slice(0, 8).map((p, i) => <div key={p.id} className="w-[72vw] shrink-0 snap-start sm:w-[42vw] lg:w-auto"><ProductCard p={p} wished={wished.has(p.id)} priority={i < 2} /></div>)}
        </div>
      </section>

      {/* Shop by weave */}
      <section className="bg-ivory-warm py-24" aria-label="Shop by collection">
        <div className="container-x">
          <SectionHead eyebrow="Shop by weave" title={<>The <span className="italic">Collections</span></>} href="/collections" linkLabel="All collections" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:grid-rows-2 lg:gap-6">
            {cats.slice(0, 6).map((c, i) => (
              <Reveal key={c.slug} delay={i * 0.06} className={i === 0 ? "col-span-2 row-span-2" : ""}>
                <Link href={`/collections/${c.slug}`} className="group relative block h-full overflow-hidden">
                  <img src={c.image_url} alt={c.name} loading="lazy" className={`w-full object-cover transition duration-[1.6s] ease-silk group-hover:scale-105 ${i === 0 ? "aspect-square md:h-full" : "aspect-[4/5]"}`} />
                  <div className="absolute inset-0 bg-gradient-to-t from-espresso/75 via-espresso/5 to-transparent" />
                  <div className="absolute bottom-0 p-5 text-ivory lg:p-7">
                    <p className="text-[10px] uppercase tracking-[0.25em] text-gold-light">{c.product_count} pieces</p>
                    <h3 className={`mt-1 font-serif ${i === 0 ? "text-4xl lg:text-5xl" : "text-2xl"}`}>{c.name}</h3>
                    {i === 0 && <p className="mt-2 max-w-xs text-sm text-ivory/80">{c.tagline}</p>}
                    <span className="mt-3 inline-block text-[11px] uppercase tracking-[0.22em] text-gold-light opacity-0 transition group-hover:opacity-100">Explore collection →</span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Bestsellers */}
      <section className="container-x py-24" aria-label="Bestselling sarees">
        <SectionHead eyebrow="Most loved" title={<>Bestselling <span className="italic">Sarees</span></>} href="/shop?flag=bestseller" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-12 lg:grid-cols-4 lg:gap-x-6">{best.map((p) => <ProductCard key={p.id} p={p} wished={wished.has(p.id)} />)}</div>
      </section>

      {/* Signature */}
      {signature && (
        <section className="container-x grid items-center gap-12 py-16 lg:grid-cols-12" aria-label="Signature collection">
          <RevealImage src={signature.image2 ?? signature.image!} alt={signature.name} className="aspect-[4/5] lg:col-span-6" />
          <Reveal className="lg:col-span-5 lg:col-start-8">
            <p className="eyebrow">The Signature Collection</p>
            <h2 className="mt-4 text-6xl leading-none text-burgundy">{signature.name}</h2>
            <p className="mt-2 font-serif text-xl italic text-gold-deep">{signature.category_name} · {signature.fabric}</p>
            <p className="mt-8 text-[17px] leading-[1.9] text-espresso-soft">{sig?.story}</p>
            <p className="mt-6 text-2xl text-burgundy">{bdt(signature.price)}</p>
            <div className="mt-8 flex gap-3"><Link href={`/product/${signature.slug}`} className="btn-primary">Discover the piece</Link><Link href="/shop?sort=featured" className="btn-outline">The full edit</Link></div>
          </Reveal>
        </section>
      )}

      {/* Bridal */}
      <section className="relative mt-16 overflow-hidden" aria-label="Bridal couture">
        <RevealImage src="/art/site/bridal.svg" alt="" className="h-[80vh] min-h-[520px]" />
        <div className="absolute inset-0 bg-gradient-to-r from-burgundy-deep/90 via-burgundy-deep/50 to-transparent" />
        <div className="container-x absolute inset-0 flex items-center">
          <Reveal className="max-w-xl text-ivory">
            <p className="eyebrow text-gold-light">Bridal Couture</p>
            <h2 className="mt-4 text-5xl leading-[1.05] sm:text-7xl">For the day you will <span className="italic text-gold-light">remember forever.</span></h2>
            <p className="mt-6 text-ivory/80">Heirloom Benarasi, Katan and Kanjivaram — chosen with you, in our boutique or over a private video consultation.</p>
            <div className="mt-10 flex flex-wrap gap-4"><Link href="/bridal" className="btn-gold">Enter the bridal salon</Link><Link href="/bridal#consultation" className="btn-ghost-light">Book a consultation</Link></div>
          </Reveal>
        </div>
      </section>

      <FabricStudio />

      {/* 3D experience + Design your elegance */}
      <section className="container-x grid gap-6 py-24 lg:grid-cols-2" aria-label="Experiences">
        <Reveal className="relative overflow-hidden bg-burgundy p-10 text-ivory lg:p-14">
          <p className="eyebrow text-gold-light">Experience Every Detail</p>
          <h2 className="mt-4 text-4xl sm:text-5xl">Turn it. Zoom in.<br /><span className="italic text-gold-light">Follow the thread.</span></h2>
          <p className="mt-6 max-w-md text-ivory/80">Every product page lets you rotate through the drape, border, pallu and weave close-up, zoom into the motifs and switch colours instantly.</p>
          {signature && <Link href={`/product/${signature.slug}#viewer`} className="btn-ghost-light mt-10">Try it on {signature.name}</Link>}
        </Reveal>
        <Reveal delay={0.1} className="relative grid overflow-hidden bg-beige sm:grid-cols-2">
          <img alt="Preview of a custom saree design" className="h-full min-h-[280px] w-full object-cover" src={svgDataUri(sareeSVG({ body: "#1F5A4A", accent: "#C9A66B", motif: "paisley", border: "temple", view: "drape", tag: false }))} />
          <div className="p-10">
            <p className="eyebrow">Design Your Elegance</p>
            <h2 className="mt-4 text-4xl text-burgundy">A saree that has never existed before.</h2>
            <p className="mt-5 text-espresso-soft">Choose the fabric, colour, border, pallu and blouse — see it come alive, then send it to our atelier for a quotation.</p>
            <Link href="/design-your-elegance" className="btn-primary mt-8">Start designing</Link>
          </div>
        </Reveal>
      </section>

      {/* Limited edition */}
      {limited.length > 0 && (
        <section className="bg-burgundy-deep py-24 text-ivory" aria-label="Limited edition">
          <div className="container-x">
            <Reveal className="mb-12 max-w-2xl"><p className="eyebrow text-gold-light">Limited Edition</p><h2 className="mt-3 text-5xl">Made once, in small numbers.</h2><p className="mt-4 text-ivory/70">The number shown is the true size of each run. When a piece is gone, it is not remade.</p></Reveal>
            <div className="grid gap-8 md:grid-cols-3">
              {limited.map((p) => (
                <Link key={p.id} href={`/product/${p.slug}`} className="group">
                  <div className="overflow-hidden"><img src={p.image!} alt={p.name} loading="lazy" className="aspect-[4/5] w-full object-cover transition duration-[1.4s] ease-silk group-hover:scale-105" /></div>
                  <div className="mt-4 flex justify-between"><div><h3 className="font-serif text-2xl">{p.name}</h3><p className="text-xs uppercase tracking-[0.2em] text-gold-light">{p.limited_edition_size} pieces made · {p.total_stock > 0 ? `${p.total_stock} available` : "Sold out"}</p></div><p>{bdt(p.price)}</p></div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Art of weaving */}
      <section className="container-x py-24" aria-label="The art of weaving">
        <SectionHead eyebrow="The Art of Weaving" title={<>Slow hands, <span className="italic">lasting beauty</span></>} center />
        <div className="grid gap-10 md:grid-cols-4">
          {weaveSteps.map(([n, t, d], i) => (
            <Reveal key={n} delay={i * 0.1} className="border-t border-gold pt-6">
              <p className="font-serif text-5xl text-gold">{n}</p><h3 className="mt-4 text-2xl text-burgundy">{t}</h3><p className="mt-3 text-[15px] leading-relaxed text-espresso-soft">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Reviews (only real, approved reviews are shown) */}
      {reviews.length > 0 && (
        <section className="bg-ivory-warm py-24" aria-label="Customer reviews">
          <div className="container-x">
            <SectionHead eyebrow="In their words" title="Client Notes" center />
            <div className="grid gap-6 md:grid-cols-3">
              {reviews.map((r, i) => (
                <Reveal key={i} delay={i * 0.08} className="card p-8">
                  <p className="text-gold" aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}</p>
                  <p className="mt-4 font-serif text-xl leading-snug text-burgundy">“{r.body}”</p>
                  <p className="mt-6 text-xs uppercase tracking-[0.2em] text-espresso-soft">{r.full_name} · <Link className="link-u" href={`/product/${r.slug}`}>{r.product_name}</Link></p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Journal */}
      {posts.length > 0 && (
        <section className="container-x py-24" aria-label="Fashion journal">
          <SectionHead eyebrow="Fashion Editorial" title={<>The <span className="italic">Journal</span></>} href="/journal" linkLabel="Read the journal" />
          <div className="grid gap-8 md:grid-cols-3">
            {posts.map((p, i) => (
              <Reveal key={p.slug} delay={i * 0.08}>
                <Link href={`/journal/${p.slug}`} className="group block">
                  <div className="overflow-hidden"><img src={p.cover_url} alt="" loading="lazy" className="aspect-[3/2] w-full object-cover transition duration-[1.4s] ease-silk group-hover:scale-105" /></div>
                  <p className="eyebrow mt-5">{p.section} · {dateFmt(p.published_at)}</p>
                  <h3 className="mt-2 font-serif text-2xl text-burgundy group-hover:underline">{p.title}</h3>
                  <p className="mt-2 text-sm text-espresso-soft">{p.excerpt}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Lookbook strip from collections */}
      <section className="overflow-hidden py-12" aria-label="Lookbook">
        <div className="no-scrollbar flex gap-4 overflow-x-auto px-5">
          {cols.map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`} className="group relative h-[46vh] min-h-[320px] w-[70vw] shrink-0 overflow-hidden sm:w-[34vw]">
              <img src={c.image_url} alt={c.name} loading="lazy" className="h-full w-full object-cover transition duration-[1.6s] ease-silk group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso/70 to-transparent" />
              <p className="absolute bottom-6 left-6 font-serif text-3xl text-ivory">{c.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="container-x py-20 text-center" aria-label="Newsletter">
        <Reveal className="mx-auto max-w-xl">
          <p className="eyebrow">ASMÉ Privilege</p>
          <h2 className="mt-3 text-5xl text-burgundy">Be the first to know.</h2>
          <p className="mt-4 text-espresso-soft">Collection launches, atelier stories and member-only previews.</p>
          <div className="mt-8"><Newsletter /></div>
          {settings.social?.instagram && <a href={settings.social.instagram} target="_blank" rel="noopener noreferrer" className="link-u mt-6 inline-block text-[12px] uppercase tracking-[0.22em] text-burgundy">Follow us on Instagram</a>}
        </Reveal>
      </section>
    </>
  );
}
