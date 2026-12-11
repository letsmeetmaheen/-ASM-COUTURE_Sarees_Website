import type { Metadata } from "next";
import Link from "next/link";
import { getCart } from "@/server/cart";
import { getCurrentUser } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { sslczConfigured } from "@/server/payments/sslcommerz";
import { sql } from "@/lib/db";
import { CheckoutForm } from "@/components/shop/CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function Checkout({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const [cart, user, settings, sp] = await Promise.all([getCart(), getCurrentUser(), getSettings(), searchParams]);
  if (!cart.lines.length) return <div className="container-x py-24 text-center"><h1 className="text-4xl text-burgundy">Your bag is empty</h1><Link href="/shop" className="btn-primary mt-8">Explore sarees</Link></div>;
  const addresses = user ? await sql`select * from addresses where user_id = ${user.id} order by is_default desc, created_at desc` : [];
  return (
    <div className="container-x pt-12">
      <p className="eyebrow">Secure checkout</p><h1 className="mb-10 mt-3 text-5xl text-burgundy">Checkout</h1>
      {sp.payment === "invalid" && <p className="mb-6 border-l-2 border-burgundy bg-burgundy/5 p-4 text-sm">We couldn't verify that payment. If money was deducted, contact us with your order number — nothing will be lost.</p>}
      {!user && <p className="mb-8 text-sm text-espresso-soft">Have an account? <Link className="underline" href="/account/login?next=/checkout">Sign in</Link> to use saved addresses and earn Privilege points.</p>}
      <CheckoutForm lines={cart.lines} user={user ? { name: user.full_name, email: user.email, phone: user.phone } : null} addresses={addresses as any}
        onlineEnabled={sslczConfigured()} delivery={settings.delivery} />
    </div>
  );
}
