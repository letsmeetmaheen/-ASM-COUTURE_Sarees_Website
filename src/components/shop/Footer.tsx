import Link from "next/link";
import { Newsletter } from "./Newsletter";

export function Footer({ contact, social }: { contact: Record<string, string>; social: Record<string, string> }) {
  const cols: [string, [string, string][]][] = [
    ["Shop", [["New arrivals", "/shop?flag=new"], ["Bestsellers", "/shop?flag=bestseller"], ["Limited edition", "/collections/limited-edition"], ["Bridal couture", "/bridal"], ["Gift a saree", "/shop"]]],
    ["Atelier", [["Design your elegance", "/design-your-elegance"], ["Book a consultation", "/bridal#consultation"], ["ASMÉ Privilege", "/account/privilege"], ["Journal & lookbook", "/journal"], ["Our story", "/about"]]],
    ["Client care", [["Track your order", "/track"], ["Delivery & returns", "/policies/delivery-returns"], ["Saree & blouse guide", "/guide"], ["Contact us", "/contact"], ["Privacy", "/policies/privacy"]]],
  ];
  return (
    <footer className="relative mt-24 overflow-hidden bg-burgundy-deep text-ivory grain">
      <div className="container-x relative grid gap-14 py-20 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="font-serif text-4xl tracking-[0.3em]">ASMÉ</p>
          <p className="mt-1 text-[10px] tracking-[0.6em] text-gold-light">COUTURE</p>
          <p className="mt-6 max-w-sm font-serif text-xl italic text-ivory/80">The Art of Elegance.</p>
          <div className="mt-10 max-w-sm"><p className="eyebrow mb-2 text-gold-light">Private letters</p><p className="mb-4 text-sm text-ivory/70">New collections, atelier stories and member previews — never more than twice a month.</p><Newsletter dark /></div>
        </div>
        {cols.map(([h, links]) => (
          <div key={h} className="lg:col-span-2">
            <p className="eyebrow mb-5 text-gold-light">{h}</p>
            <ul className="space-y-3 text-sm text-ivory/80">{links.map(([l, href]) => <li key={l}><Link className="link-u hover:text-ivory" href={href}>{l}</Link></li>)}</ul>
          </div>
        ))}
        <div className="lg:col-span-2">
          <p className="eyebrow mb-5 text-gold-light">Boutique</p>
          <address className="space-y-2 text-sm not-italic text-ivory/80">
            <p>{contact.address}</p><p>{contact.hours}</p>
            <p><a className="link-u" href={`tel:${contact.phone?.replace(/[^+\d]/g, "")}`}>{contact.phone}</a></p>
            <p><a className="link-u" href={`mailto:${contact.email}`}>{contact.email}</a></p>
          </address>
          <div className="mt-5 flex gap-4 text-xs uppercase tracking-widest text-gold-light">
            {social.instagram && <a href={social.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}
            {social.facebook && <a href={social.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>}
            {social.youtube && <a href={social.youtube} target="_blank" rel="noopener noreferrer">YouTube</a>}
          </div>
        </div>
      </div>
      <div className="gold-rule opacity-40" />
      <div className="container-x relative flex flex-col items-center justify-between gap-3 py-6 text-[11px] uppercase tracking-[0.18em] text-ivory/50 sm:flex-row">
        <p>© {new Date().getFullYear()} ASMÉ COUTURE · Dhaka, Bangladesh</p>
        <p>Cash on delivery · bKash · Nagad · Rocket · Cards</p>
      </div>
    </footer>
  );
}
