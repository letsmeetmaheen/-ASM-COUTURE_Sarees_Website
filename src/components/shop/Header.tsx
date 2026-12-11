"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useCart } from "./CartProvider";
import { IconBag, IconClose, IconHeart, IconMenu, IconSearch, IconUser } from "@/components/icons";
import { bdt } from "@/lib/format";

type NavItem = { slug: string; name: string };
type Props = { categories: NavItem[]; collections: NavItem[]; user: { name: string; isStaff: boolean } | null; announcement?: string | null };

export function Header({ categories, collections, user, announcement }: Props) {
  const path = usePathname();
  const overHero = path === "/" || path === "/bridal";
  const [scrolled, setScrolled] = useState(false);
  const [mega, setMega] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const { count, setOpen } = useCart();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { setMobile(false); setMega(false); setSearch(false); }, [path]);
  const solid = !overHero || scrolled || mega;
  const tone = solid ? "text-espresso" : "text-ivory";

  return (
    <>
      {announcement && <div className="relative z-50 bg-burgundy-deep py-2 text-center text-[11px] uppercase tracking-[0.2em] text-gold-light">{announcement}</div>}
      <header onMouseLeave={() => setMega(false)}
        className={`sticky top-0 z-50 transition-colors duration-500 ${solid ? "bg-ivory/95 shadow-[0_1px_0_#E9DFD0] backdrop-blur" : "bg-transparent"} ${overHero && !solid ? "-mb-[76px]" : ""}`}>
        <div className={`container-x flex h-[76px] items-center justify-between ${tone}`}>
          <div className="flex flex-1 items-center gap-7">
            <button className="lg:hidden" aria-label="Open menu" onClick={() => setMobile(true)}><IconMenu /></button>
            <nav className="hidden items-center gap-7 text-[12px] uppercase tracking-[0.2em] lg:flex" aria-label="Primary">
              <button onMouseEnter={() => setMega(true)} onFocus={() => setMega(true)} className="link-u uppercase tracking-[0.2em]" aria-expanded={mega}>Collections</button>
              <Link href="/shop" className="link-u">Shop</Link>
              <Link href="/bridal" className="link-u">Bridal</Link>
              <Link href="/design-your-elegance" className="link-u">Design</Link>
            </nav>
          </div>
          <Link href="/" aria-label="ASMÉ COUTURE home" className="flex flex-col items-center leading-none">
            <span className="font-serif text-[26px] tracking-[0.32em] sm:text-[30px]">ASMÉ</span>
            <span className={`mt-1 text-[9px] tracking-[0.62em] ${solid ? "text-gold-deep" : "text-gold-light"}`}>COUTURE</span>
          </Link>
          <div className="flex flex-1 items-center justify-end gap-4 sm:gap-5">
            <nav className="mr-2 hidden items-center gap-7 text-[12px] uppercase tracking-[0.2em] xl:flex" aria-label="Secondary">
              <Link href="/journal" className="link-u">Journal</Link>
              <Link href="/about" className="link-u">Our Story</Link>
            </nav>
            <button aria-label="Search" onClick={() => setSearch(true)}><IconSearch /></button>
            <Link href={user ? (user.isStaff ? "/admin" : "/account") : "/account/login"} aria-label={user ? "Your account" : "Sign in"} className="hidden sm:block"><IconUser /></Link>
            <Link href="/account/wishlist" aria-label="Wishlist" className="hidden sm:block"><IconHeart /></Link>
            <button aria-label={`Shopping bag, ${count} items`} onClick={() => setOpen(true)} className="relative">
              <IconBag />
              {count > 0 && <span className="absolute -right-2 -top-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-gold px-1 text-[10px] text-espresso">{count}</span>}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {mega && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}
              className="absolute inset-x-0 top-full hidden border-t border-beige bg-ivory shadow-xl lg:block">
              <div className="container-x grid grid-cols-12 gap-10 py-10">
                <div className="col-span-4">
                  <p className="eyebrow mb-4">By weave</p>
                  <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 font-serif text-lg">
                    {categories.map((c) => <li key={c.slug}><Link className="link-u text-espresso hover:text-burgundy" href={`/collections/${c.slug}`}>{c.name}</Link></li>)}
                  </ul>
                </div>
                <div className="col-span-3">
                  <p className="eyebrow mb-4">Collections</p>
                  <ul className="space-y-2.5 font-serif text-lg">
                    {collections.map((c) => <li key={c.slug}><Link className="link-u text-espresso hover:text-burgundy" href={`/collections/${c.slug}`}>{c.name}</Link></li>)}
                  </ul>
                </div>
                <Link href="/bridal" className="group relative col-span-5 overflow-hidden">
                  <img src="/art/site/bridal.svg" alt="" className="h-64 w-full object-cover transition duration-[1.4s] ease-silk group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-burgundy-deep/80 to-transparent" />
                  <div className="absolute bottom-6 left-6 text-ivory"><p className="eyebrow text-gold-light">Bridal Couture</p><p className="font-serif text-3xl">For the day of days</p></div>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      <AnimatePresence>{mobile && <MobileMenu categories={categories} collections={collections} user={user} close={() => setMobile(false)} />}</AnimatePresence>
      <AnimatePresence>{search && <SearchOverlay close={() => setSearch(false)} />}</AnimatePresence>
    </>
  );
}

function MobileMenu({ categories, collections, user, close }: Omit<Props, "announcement"> & { close: () => void }) {
  return (
    <motion.div className="fixed inset-0 z-[90] overflow-y-auto bg-ivory" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Menu">
      <div className="flex h-[76px] items-center justify-between px-5"><span className="font-serif text-2xl tracking-[0.3em] text-burgundy">ASMÉ</span><button onClick={close} aria-label="Close menu"><IconClose /></button></div>
      <nav className="px-6 pb-16">
        {[["Shop all", "/shop"], ["Bridal Couture", "/bridal"], ["Design Your Elegance", "/design-your-elegance"], ["Journal", "/journal"], ["Our Story", "/about"], ["Track an order", "/track"]].map(([l, h], i) => (
          <motion.div key={h} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
            <Link href={h} onClick={close} className="block border-b border-beige py-4 font-serif text-3xl text-burgundy">{l}</Link>
          </motion.div>
        ))}
        <p className="eyebrow mb-3 mt-8">By weave</p>
        <div className="grid grid-cols-2 gap-2 text-[15px]">{categories.map((c) => <Link key={c.slug} onClick={close} href={`/collections/${c.slug}`}>{c.name}</Link>)}</div>
        <p className="eyebrow mb-3 mt-8">Collections</p>
        <div className="grid grid-cols-2 gap-2 text-[15px]">{collections.map((c) => <Link key={c.slug} onClick={close} href={`/collections/${c.slug}`}>{c.name}</Link>)}</div>
        <div className="mt-10 flex gap-3">
          <Link onClick={close} href={user ? "/account" : "/account/login"} className="btn-primary flex-1">{user ? "My account" : "Sign in"}</Link>
          <Link onClick={close} href="/account/wishlist" className="btn-outline flex-1">Wishlist</Link>
        </div>
      </nav>
    </motion.div>
  );
}

type Hit = { slug: string; name: string; fabric: string; price: number; image: string | null };
function SearchOverlay({ close }: { close: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); const k = (e: KeyboardEvent) => e.key === "Escape" && close(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [close]);
  useEffect(() => {
    if (q.trim().length < 2) { setHits([]); return; }
    const ctl = new AbortController();
    const t = setTimeout(() => fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctl.signal }).then((r) => r.json()).then(setHits).catch(() => {}), 180);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);
  return (
    <motion.div className="fixed inset-0 z-[90] bg-ivory/98 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Search">
      <div className="container-x pt-8">
        <div className="flex justify-end"><button onClick={close} aria-label="Close search"><IconClose /></button></div>
        <form onSubmit={(e) => { e.preventDefault(); router.push(`/shop?q=${encodeURIComponent(q)}`); close(); }} className="mx-auto mt-10 max-w-3xl">
          <label htmlFor="site-search" className="eyebrow">Search the atelier</label>
          <input id="site-search" ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Jamdani, bridal red, organza…" className="mt-3 w-full border-b border-burgundy/30 bg-transparent pb-4 font-serif text-4xl text-burgundy outline-none placeholder:text-burgundy/30 sm:text-5xl" />
        </form>
        <div className="mx-auto mt-8 max-w-3xl">
          {hits.length > 0 ? (
            <ul className="grid gap-4 sm:grid-cols-2">
              {hits.map((h) => (
                <li key={h.slug}><Link href={`/product/${h.slug}`} onClick={close} className="flex items-center gap-4 p-2 hover:bg-beige/50">
                  {h.image && <img src={h.image} alt="" className="h-20 w-16 object-cover" />}
                  <div><p className="font-serif text-xl text-burgundy">{h.name}</p><p className="text-xs text-espresso-soft">{h.fabric} · {bdt(h.price)}</p></div>
                </Link></li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-wrap gap-2">{["Jamdani", "Benarasi", "Bridal", "Organza", "Cotton", "Katan"].map((s) => <button key={s} onClick={() => setQ(s)} className="border border-beige-dark px-4 py-2 text-sm hover:border-gold">{s}</button>)}</div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
