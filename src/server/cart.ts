import "server-only";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import type postgres from "postgres";
import { sql } from "@/lib/db";
import { getCurrentUser, hashToken } from "./auth";

export const CART_COOKIE = "asme_cart";
type Tx = postgres.TransactionSql | postgres.Sql;

export type CartLine = {
  variant_id: string; product_id: string; slug: string; name: string; color_name: string; color_hex: string; sku: string;
  unit_price: number; compare_at_price: number | null; quantity: number; stock: number; available: boolean; image_url: string | null;
};

export async function getCartId(create: boolean): Promise<string | null> {
  const user = await getCurrentUser();
  if (user) {
    const [row] = await sql<{ id: string }[]>`select id from carts where user_id = ${user.id}`;
    if (row) return row.id;
    if (!create) return null;
    const [n] = await sql<{ id: string }[]>`insert into carts (user_id) values (${user.id}) on conflict (user_id) do update set updated_at = now() returning id`;
    return n.id;
  }
  const jar = await cookies();
  const token = jar.get(CART_COOKIE)?.value;
  if (token) {
    const [row] = await sql<{ id: string }[]>`select id from carts where token_hash = ${hashToken(token)}`;
    if (row) return row.id;
  }
  if (!create) return null;
  const fresh = randomBytes(24).toString("base64url");
  const [n] = await sql<{ id: string }[]>`insert into carts (token_hash) values (${hashToken(fresh)}) returning id`;
  jar.set(CART_COOKIE, fresh, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 60 });
  return n.id;
}

export async function getCartLines(cartId: string, tx: Tx = sql, lock = false): Promise<CartLine[]> {
  const rows = await tx<CartLine[]>`
    select v.id as variant_id, p.id as product_id, p.slug, p.name, v.color_name, v.color_hex, v.sku,
      coalesce(v.price_override, p.base_price) as unit_price, p.compare_at_price, ci.quantity, v.stock,
      (p.status = 'active' and v.is_active) as available,
      (select url from product_images i where i.product_id = p.id and (i.variant_id = v.id or i.variant_id is null) order by (i.variant_id = v.id) desc, sort_order limit 1) as image_url
    from cart_items ci join product_variants v on v.id = ci.variant_id join products p on p.id = v.product_id
    where ci.cart_id = ${cartId}
    order by v.id
    ${lock ? tx`for update of v` : tx``}`;
  return rows;
}

export async function getCart() {
  const id = await getCartId(false);
  if (!id) return { id: null, lines: [] as CartLine[], count: 0, subtotal: 0 };
  const lines = await getCartLines(id);
  return { id, lines, count: lines.reduce((s, l) => s + l.quantity, 0), subtotal: lines.reduce((s, l) => s + l.unit_price * l.quantity, 0) };
}

export async function addToCart(variantId: string, qty: number) {
  const [v] = await sql<{ stock: number; ok: boolean }[]>`
    select v.stock, (v.is_active and p.status = 'active') as ok from product_variants v join products p on p.id = v.product_id where v.id = ${variantId}`;
  if (!v || !v.ok) return { error: "This saree is no longer available." };
  if (v.stock <= 0) return { error: "Sorry — this colour is sold out." };
  const cartId = (await getCartId(true))!;
  const [existing] = await sql<{ quantity: number }[]>`select quantity from cart_items where cart_id = ${cartId} and variant_id = ${variantId}`;
  const next = Math.min((existing?.quantity ?? 0) + qty, v.stock, 10);
  if (existing && next === existing.quantity) return { error: `Only ${v.stock} available — you already have them in your bag.` };
  await sql`insert into cart_items (cart_id, variant_id, quantity) values (${cartId}, ${variantId}, ${next})
    on conflict (cart_id, variant_id) do update set quantity = excluded.quantity`;
  await sql`update carts set updated_at = now() where id = ${cartId}`;
  return { ok: true, capped: next < (existing?.quantity ?? 0) + qty };
}

export async function setCartQty(variantId: string, qty: number) {
  const cartId = await getCartId(false);
  if (!cartId) return;
  if (qty <= 0) { await sql`delete from cart_items where cart_id = ${cartId} and variant_id = ${variantId}`; return; }
  const [v] = await sql<{ stock: number }[]>`select stock from product_variants where id = ${variantId}`;
  const q = Math.max(1, Math.min(qty, v?.stock ?? 0, 10));
  if (!v || v.stock <= 0) { await sql`delete from cart_items where cart_id = ${cartId} and variant_id = ${variantId}`; return; }
  await sql`update cart_items set quantity = ${q} where cart_id = ${cartId} and variant_id = ${variantId}`;
}

/** Called right after login/registration: folds the guest cart into the account cart. */
export async function mergeGuestCart(userId: string) {
  const jar = await cookies();
  const token = jar.get(CART_COOKIE)?.value;
  if (!token) return;
  await sql.begin(async (tx) => {
    const [guest] = await tx<{ id: string }[]>`select id from carts where token_hash = ${hashToken(token)}`;
    if (!guest) return;
    const [mine] = await tx<{ id: string }[]>`insert into carts (user_id) values (${userId}) on conflict (user_id) do update set updated_at = now() returning id`;
    await tx`insert into cart_items (cart_id, variant_id, quantity)
      select ${mine.id}, gi.variant_id, gi.quantity from cart_items gi where gi.cart_id = ${guest.id}
      on conflict (cart_id, variant_id) do update set quantity = least(10, cart_items.quantity + excluded.quantity)`;
    await tx`delete from carts where id = ${guest.id}`;
  });
  jar.delete(CART_COOKIE);
}
