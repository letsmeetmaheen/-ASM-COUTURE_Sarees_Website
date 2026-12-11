import type { Metadata } from "next";
import { getSettings } from "@/server/settings";
import { getCurrentUser } from "@/server/auth";
import { ContactForm } from "@/components/shop/ContactForm";
export const metadata: Metadata = { title: "Contact" };
export default async function Contact() {
  const [s, user] = await Promise.all([getSettings(), getCurrentUser()]);
  const c = s.contact ?? {};
  return (
    <div className="container-x grid gap-16 pt-14 lg:grid-cols-12">
      <div className="lg:col-span-5"><p className="eyebrow">Client care</p><h1 className="mt-3 text-6xl text-burgundy">We'd love to hear from you.</h1>
        <dl className="mt-10 space-y-5 text-[15px]"><div><dt className="label">Boutique</dt><dd>{c.address}</dd></div><div><dt className="label">Hours</dt><dd>{c.hours}</dd></div><div><dt className="label">Phone</dt><dd>{c.phone}</dd></div><div><dt className="label">Email</dt><dd>{c.email}</dd></div><div><dt className="label">WhatsApp</dt><dd><a className="underline" href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noopener noreferrer">Chat with a stylist</a></dd></div></dl></div>
      <div className="lg:col-span-6 lg:col-start-7"><ContactForm defaults={user ? { name: user.full_name, email: user.email } : undefined} /></div>
    </div>
  );
}
