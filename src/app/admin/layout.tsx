import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/server/auth";
import { logoutAction } from "@/app/actions/auth";
import { sql } from "@/lib/db";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · ASMÉ Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const [c] = await sql`select (select count(*)::int from orders where status = 'pending') orders, (select count(*)::int from custom_orders where status = 'new') reqs, (select count(*)::int from appointments where status = 'requested') appts, (select count(*)::int from support_messages where status = 'open') support, (select count(*)::int from reviews where status = 'pending') reviews, (select count(*)::int from product_variants where is_active and stock <= low_stock_threshold) low`;
  const nav: [string, string, number?][] = [["Dashboard", "/admin"], ["Orders", "/admin/orders", c.orders], ["Products", "/admin/products"], ["Inventory", "/admin/inventory", c.low], ["Customers", "/admin/customers"], ["Design requests", "/admin/requests", c.reqs], ["Appointments", "/admin/appointments", c.appts], ["Support inbox", "/admin/support", c.support], ["Reviews", "/admin/reviews", c.reviews], ["Coupons", "/admin/coupons"], ["Collections", "/admin/taxonomy"], ["Journal", "/admin/journal"], ["Site content", "/admin/content"], ["Newsletter", "/admin/newsletter"], ["Audit log", "/admin/audit"]];
  return (
    <div className="min-h-screen bg-[#F7F3EC] font-sans text-espresso">
      <aside className="no-print fixed inset-y-0 left-0 hidden w-60 flex-col bg-burgundy-deep text-ivory lg:flex">
        <Link href="/admin" className="px-6 py-6"><p className="font-serif text-2xl tracking-[0.3em]">ASMÉ</p><p className="text-[9px] tracking-[0.5em] text-gold-light">ADMIN</p></Link>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 text-sm" aria-label="Admin">
          {nav.map(([l, h, n]) => <Link key={h} href={h} className="flex items-center justify-between rounded px-3 py-2 text-ivory/80 hover:bg-white/10 hover:text-ivory">{l}{!!n && <span className="rounded-full bg-gold px-1.5 text-[10px] text-espresso">{n}</span>}</Link>)}
        </nav>
        <div className="border-t border-white/10 p-4 text-xs text-ivory/60"><p>{user.full_name} · {user.role}</p><div className="mt-2 flex gap-3"><Link href="/" className="underline">View store</Link><form action={logoutAction}><button className="underline">Sign out</button></form></div></div>
      </aside>
      <div className="no-print sticky top-0 z-10 flex items-center gap-3 overflow-x-auto bg-burgundy-deep px-4 py-3 text-xs text-ivory lg:hidden">
        {nav.map(([l, h]) => <Link key={h} href={h} className="shrink-0">{l}</Link>)}
      </div>
      <main className="p-5 lg:ml-60 lg:p-10">{children}</main>
    </div>
  );
}
