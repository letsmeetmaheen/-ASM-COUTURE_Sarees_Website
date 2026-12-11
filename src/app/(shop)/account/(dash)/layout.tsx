import Link from "next/link";
import { requireUser } from "@/server/auth";
import { logoutAction } from "@/app/actions/auth";
import { sql } from "@/lib/db";

export const metadata = { robots: { index: false } };
const NAV: [string, string][] = [["Overview", "/account"], ["Orders", "/account/orders"], ["Wishlist", "/account/wishlist"], ["Addresses", "/account/addresses"], ["Privilege", "/account/privilege"], ["Design requests", "/account/requests"], ["Appointments", "/account/appointments"], ["Reviews", "/account/reviews"], ["Notifications", "/account/notifications"], ["Profile & security", "/account/profile"]];

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int n from notifications where user_id = ${user.id} and read_at is null`;
  return (
    <div className="container-x grid gap-12 pt-12 lg:grid-cols-[240px_1fr]">
      <aside>
        <p className="eyebrow">Welcome</p><p className="mt-2 font-serif text-3xl text-burgundy">{user.full_name.split(" ")[0]}</p>
        <p className="mt-1 text-xs uppercase tracking-[0.2em] text-gold-deep">{user.membership_tier} member · {user.loyalty_points} pts</p>
        <nav className="no-scrollbar mt-8 flex gap-4 overflow-x-auto text-sm lg:flex-col lg:gap-2.5" aria-label="Account">
          {NAV.map(([l, h]) => <Link key={h} href={h} className="shrink-0 hover:text-burgundy">{l}{h === "/account/notifications" && n > 0 && <span className="ml-2 rounded-full bg-gold px-1.5 text-[10px]">{n}</span>}</Link>)}
          {user.role !== "customer" && <Link href="/admin" className="shrink-0 text-burgundy">Admin dashboard →</Link>}
          <form action={logoutAction}><button className="shrink-0 text-espresso-soft underline">Sign out</button></form>
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
