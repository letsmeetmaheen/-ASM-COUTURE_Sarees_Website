import { requireUser } from "@/server/auth";
import { sql } from "@/lib/db";
import { productCardsByIds } from "@/server/catalog";
import { ProductCard } from "@/components/shop/ProductCard";
export default async function Wishlist() {
  const user = await requireUser("/account/wishlist");
  const ids = (await sql`select product_id from wishlists where user_id = ${user.id} order by created_at desc`).map((r) => r.product_id as string);
  const items = await productCardsByIds(ids);
  return <div><h1 className="mb-10 text-5xl text-burgundy">Wishlist</h1>{items.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">{items.map((p) => <ProductCard key={p.id} p={p} wished />)}</div> : <p className="text-espresso-soft">Tap the heart on any saree to save it here.</p>}</div>;
}
