"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { addToCart, setCartQty, getCart } from "@/server/cart";
import { sql } from "@/lib/db";
import { getCurrentUser } from "@/server/auth";

const uuid = z.string().uuid();

export async function addToCartAction(variantId: string, qty = 1) {
  if (!uuid.safeParse(variantId).success) return { error: "Invalid item." };
  const r = await addToCart(variantId, Math.max(1, Math.min(10, Math.floor(qty))));
  revalidatePath("/", "layout");
  const cart = await getCart();
  return { ...r, count: cart.count };
}
export async function setQtyAction(variantId: string, qty: number) {
  if (!uuid.safeParse(variantId).success) return;
  await setCartQty(variantId, Math.floor(qty));
  revalidatePath("/", "layout");
}
export async function getCartAction() {
  const c = await getCart();
  return { lines: c.lines, count: c.count, subtotal: c.subtotal };
}
export async function toggleWishlistAction(productId: string) {
  const user = await getCurrentUser();
  if (!user) return { needsLogin: true };
  if (!uuid.safeParse(productId).success) return { error: "Invalid" };
  const del = await sql`delete from wishlists where user_id = ${user.id} and product_id = ${productId} returning 1`;
  if (!del.length) await sql`insert into wishlists (user_id, product_id) values (${user.id}, ${productId}) on conflict do nothing`;
  revalidatePath("/account/wishlist");
  return { saved: !del.length };
}
