import type { Metadata } from "next";
import { CartPageClient } from "@/components/shop/CartPageClient";
import { getCart } from "@/server/cart";
export const metadata: Metadata = { title: "Shopping Bag", robots: { index: false } };
export default async function CartPage() {
  const cart = await getCart();
  return <div className="container-x pt-14"><p className="eyebrow">Your selection</p><h1 className="mb-12 mt-3 text-5xl text-burgundy">Shopping Bag</h1><CartPageClient initial={cart.lines} /></div>;
}
