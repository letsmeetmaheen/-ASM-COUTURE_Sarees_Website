import type { Metadata } from "next";
import Link from "next/link";
import { productsInCollection } from "@/server/catalog";
import { getCurrentUser } from "@/server/auth";
import { ProductCard } from "@/components/shop/ProductCard";
import { Reveal, RevealImage } from "@/components/shop/Reveal";
import { SilkCanvas } from "@/components/shop/SilkCanvas";
import { AppointmentForm } from "@/components/shop/AppointmentForm";

export const metadata: Metadata = { title: "Bridal Couture", description: "Bridal Benarasi, Katan and Kanjivaram sarees, wedding and reception collections, custom bridal design and private consultations in Dhaka." };

export default async function Bridal() {
  const [bridal, wedding, party, user] = await Promise.all([productsInCollection("bridal", 8), productsInCollection("wedding", 4), productsInCollection("party-wear", 4), getCurrentUser()]);
  const chapters = [
    ["Engagement", "Soft silks and organzas in blush, gold and ivory — luminous for photographs.", "/collections/organza"],
    ["Holud & Mehendi", "Mustard, marigold and green; Kanjivaram and Katan with joyous borders.", "/collections/kanjivaram"],
    ["The Wedding", "Heirloom Benarasi and Katan in reds and maroons, heavy with zari.", "/collections/benarasi"],
    ["Reception", "Jewel tones, rani pink and emerald; sculpted katan and evening georgette.", "/collections/katan"],
  ];
  return (
    <>
      <section className="relative h-[100svh] min-h-[620px] overflow-hidden bg-burgundy-deep">
        <SilkCanvas base="#8C1C3A" deep="#2E0812" gold="#F0D08A" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-burgundy-deep via-transparent to-burgundy-deep/40" />
        <div className="container-x relative flex h-full flex-col items-center justify-center text-center text-ivory">
          <Reveal><p className="eyebrow text-gold-light">ASMÉ Bridal Couture</p><h1 className="mt-6 text-6xl font-light leading-none sm:text-8xl">The bridal <span className="italic text-gold-light">salon</span></h1>
            <p className="mx-auto mt-8 max-w-lg text-ivory/80">From the first engagement photograph to the last reception dance — sarees chosen with you, one chapter at a time.</p>
            <div className="mt-10 flex flex-wrap justify-center gap-4"><a href="#consultation" className="btn-gold">Book a private consultation</a><Link href="/design-your-elegance" className="btn-ghost-light">Design a bridal saree</Link></div></Reveal>
        </div>
      </section>
      <section className="container-x py-24" aria-label="Wedding chapters">
        <Reveal className="mb-14 text-center"><p className="eyebrow">Every chapter</p><h2 className="mt-3 text-5xl text-burgundy">Four days, four sarees.</h2></Reveal>
        <div className="grid gap-6 md:grid-cols-4">{chapters.map(([t, d, h], i) => <Reveal key={t} delay={i * 0.08}><Link href={h} className="group block border-t border-gold pt-6"><p className="font-serif text-4xl text-gold">0{i + 1}</p><h3 className="mt-3 text-3xl text-burgundy">{t}</h3><p className="mt-3 text-sm text-espresso-soft">{d}</p><span className="mt-4 inline-block text-[11px] uppercase tracking-[0.2em] text-burgundy group-hover:underline">Explore →</span></Link></Reveal>)}</div>
      </section>
      <section className="container-x pb-24" aria-label="Bridal sarees"><Reveal className="mb-10"><p className="eyebrow">The bridal edit</p><h2 className="mt-3 text-5xl text-burgundy">Bridal sarees</h2></Reveal><div className="grid grid-cols-2 gap-x-4 gap-y-12 lg:grid-cols-4 lg:gap-x-6">{bridal.map((p) => <ProductCard key={p.id} p={p} />)}</div></section>
      <section className="grid lg:grid-cols-2" aria-label="Custom bridal">
        <RevealImage src="/art/collections/wedding.svg" alt="" className="min-h-[420px]" />
        <div className="flex items-center bg-burgundy p-10 text-ivory lg:p-20"><Reveal><p className="eyebrow text-gold-light">Custom bridal design</p><h2 className="mt-4 text-5xl">Your heirloom, woven to order.</h2><p className="mt-6 text-ivory/80">Work with our designers on colour, motif, border and blouse. Lead times depend on complexity — we'll tell you honestly at your first meeting.</p><Link href="/design-your-elegance" className="btn-gold mt-10">Begin your design</Link></Reveal></div>
      </section>
      {wedding.length > 0 && <section className="container-x py-24" aria-label="Wedding and guests"><Reveal className="mb-10 flex items-end justify-between"><div><p className="eyebrow">For the celebrations</p><h2 className="mt-3 text-5xl text-burgundy">Wedding & reception</h2></div><Link href="/collections/wedding" className="link-u text-[12px] uppercase tracking-[0.2em]">View all →</Link></Reveal><div className="grid grid-cols-2 gap-x-4 gap-y-12 lg:grid-cols-4 lg:gap-x-6">{wedding.map((p) => <ProductCard key={p.id} p={p} />)}</div></section>}
      {party.length > 0 && <section className="container-x pb-24" aria-label="Wedding guest"><Reveal className="mb-10 flex items-end justify-between"><div><p className="eyebrow">For the guests</p><h2 className="mt-3 text-5xl text-burgundy">Wedding guest</h2></div><Link href="/shop?occasion=wedding-guest" className="link-u text-[12px] uppercase tracking-[0.2em]">View all →</Link></Reveal><div className="grid grid-cols-2 gap-x-4 gap-y-12 lg:grid-cols-4 lg:gap-x-6">{party.map((p) => <ProductCard key={p.id} p={p} />)}</div></section>}
      <section id="consultation" className="scroll-mt-24 bg-ivory-warm py-24" aria-label="Book a consultation">
        <div className="container-x grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4"><p className="eyebrow">Private consultation</p><h2 className="mt-3 text-5xl text-burgundy">Let's find your saree together.</h2><p className="mt-6 text-espresso-soft">A 90-minute appointment with a stylist, in our Dhaka boutique or by video call. We'll pull pieces in your colours and budget before you arrive.</p></div>
          <div className="lg:col-span-8"><AppointmentForm defaults={user ? { name: user.full_name, email: user.email, phone: user.phone } : undefined} /></div>
        </div>
      </section>
    </>
  );
}
