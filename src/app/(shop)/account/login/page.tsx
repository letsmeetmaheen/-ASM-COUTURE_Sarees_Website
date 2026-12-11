import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { LoginForm } from "@/components/shop/AuthForms";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (await getCurrentUser()) redirect(sp.next?.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/account");
  return (
    <div className="grid min-h-[80vh] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-burgundy lg:block"><img src="/art/collections/bridal.svg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" /><div className="absolute bottom-12 left-12 max-w-sm text-ivory"><p className="eyebrow text-gold-light">ASMÉ Privilege</p><p className="mt-3 font-serif text-4xl">Points on every purchase, early access and private styling.</p></div></div>
      <div className="flex items-center justify-center px-6 py-16"><div className="w-full max-w-md"><p className="eyebrow">ASMÉ COUTURE</p><h1 className="mb-10 mt-3 text-5xl text-burgundy">Sign in</h1><LoginForm next={sp.next} /></div></div>
    </div>
  );
}
