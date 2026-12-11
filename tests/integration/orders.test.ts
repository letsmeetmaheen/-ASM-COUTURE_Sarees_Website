/**
 * Integration tests against a real Postgres (DATABASE_URL). Run with: npm run test:integration
 * They exercise the same server modules the app uses — no mocks except the payment gateway HTTP calls.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { sql } from "@/lib/db";
import { placeOrder, cancelOrder, updateOrderStatus, OrderError } from "@/server/orders";
import { verifySslczPayment, failSslczPayment } from "@/server/payments/sslcommerz";

const input = (o: Partial<Parameters<typeof placeOrder>[1]> = {}) => ({ full_name: "Test Buyer", phone: "01712345678", email: `buyer${Math.random().toString(36).slice(2, 7)}@example.com`, district: "Dhaka", area: "Gulshan", address_line: "House 1, Road 2", delivery_method: "standard" as const, payment_method: "cod" as const, ...o });

async function cartWith(variantId: string, qty: number) {
  const [c] = await sql`insert into carts (token_hash) values (${"t" + Math.random()}) returning id`;
  await sql`insert into cart_items (cart_id, variant_id, quantity) values (${c.id}, ${variantId}, ${qty})`;
  return c.id as string;
}
async function variantWithStock(stock: number) {
  const [v] = await sql`select v.id, p.base_price from product_variants v join products p on p.id = v.product_id where p.status = 'active' order by v.sku limit 1`;
  await sql`update product_variants set stock = ${stock} where id = ${v.id}`;
  return { id: v.id as string, price: Number(v.base_price) };
}
const stockOf = async (id: string) => (await sql`select stock from product_variants where id = ${id}`)[0].stock as number;
let admin: string;
const okFetch = (body: object) => (async () => new Response(JSON.stringify(body))) as unknown as typeof fetch;

beforeAll(async () => {
  if (!/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? "") && process.env.ALLOW_INTEGRATION_DB !== "1") throw new Error("Refusing to run integration tests against a non-local database. Set ALLOW_INTEGRATION_DB=1 to override.");
  process.env.SSLCOMMERZ_STORE_ID = "test"; process.env.SSLCOMMERZ_STORE_PASSWORD = "test";
  admin = (await sql`select id from users where role = 'admin' limit 1`)[0].id;
});
afterAll(async () => { await sql.end(); });

describe("checkout", () => {
  it("prices from the database, decrements stock and records inventory", async () => {
    const v = await variantWithStock(5);
    const r = await placeOrder(await cartWith(v.id, 2), input(), null);
    const [o] = await sql`select * from orders where id = ${r.orderId}`;
    expect(Number(o.subtotal)).toBe(v.price * 2);
    expect(Number(o.total)).toBe(v.price * 2 + (v.price * 2 >= 25000 ? 0 : 120));
    expect(await stockOf(v.id)).toBe(3);
    const [m] = await sql`select * from inventory_movements where reference = ${r.orderNumber}`;
    expect(m.change).toBe(-2);
  });

  it("never oversells under concurrent checkouts", async () => {
    const v = await variantWithStock(1);
    const carts = await Promise.all(Array.from({ length: 6 }, () => cartWith(v.id, 1)));
    const results = await Promise.allSettled(carts.map((c) => placeOrder(c, input(), null)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected" && (r.reason as Error) instanceof OrderError)).toHaveLength(5);
    expect(await stockOf(v.id)).toBe(0);
  });

  it("applies coupons server-side and enforces per-customer limits", async () => {
    const v = await variantWithStock(5);
    const email = "coupon-tester@example.com";
    await sql`delete from coupon_redemptions where email = ${email}`;
    const r = await placeOrder(await cartWith(v.id, 1), input({ email, coupon_code: "welcome10" }), null);
    const [o] = await sql`select discount, subtotal from orders where id = ${r.orderId}`;
    expect(Number(o.discount)).toBe(Math.min(3000, Math.round(Number(o.subtotal) * 0.1)));
    await expect(placeOrder(await cartWith(v.id, 1), input({ email, coupon_code: "WELCOME10" }), null)).rejects.toThrow(/already used/);
  });

  it("cancelling restores stock exactly once", async () => {
    const v = await variantWithStock(4);
    const r = await placeOrder(await cartWith(v.id, 3), input(), null);
    expect(await stockOf(v.id)).toBe(1);
    await cancelOrder(r.orderId, admin, "test");
    await cancelOrder(r.orderId, admin, "test again");
    expect(await stockOf(v.id)).toBe(4);
  });

  it("COD delivery marks paid and awards loyalty points to account holders", async () => {
    const v = await variantWithStock(3);
    const [u] = await sql`insert into users (email, password_hash) values (${`loyal${Date.now()}@example.com`}, 'x') returning id`;
    await sql`insert into profiles (user_id, full_name) values (${u.id}, 'Loyal Customer')`;
    const r = await placeOrder(await cartWith(v.id, 1), input(), { id: u.id, membership_tier: "classic" });
    for (const s of ["confirmed", "processing", "shipped", "delivered"]) await updateOrderStatus(r.orderId, s, admin);
    const [o] = await sql`select payment_status, points_awarded, delivery_charge, total from orders where id = ${r.orderId}`;
    expect(o.payment_status).toBe("paid");
    expect(o.points_awarded).toBe(Math.floor((Number(o.total) - Number(o.delivery_charge)) / 100));
    await expect(updateOrderStatus(r.orderId, "pending", admin)).rejects.toThrow();
  });
});

describe("SSLCommerz verification", () => {
  async function onlineOrder() {
    const v = await variantWithStock(2);
    const r = await placeOrder(await cartWith(v.id, 1), input({ payment_method: "sslcommerz" }), null);
    return { ...r, v };
  }
  it("marks paid only when the validation API confirms status, tran_id, amount and currency", async () => {
    const o = await onlineOrder();
    const bad = await verifySslczPayment(o.tranId!, "val1", "redirect_success", okFetch({ status: "VALID", tran_id: o.tranId, amount: String(o.total - 1), currency_type: "BDT" }));
    expect(bad.ok).toBe(false);
    expect((await sql`select payment_status from orders where id = ${o.orderId}`)[0].payment_status).toBe("pending");
    const forged = await verifySslczPayment(o.tranId!, "forged", "redirect_success", okFetch({ status: "INVALID_TRANSACTION" }));
    expect(forged.ok).toBe(false);
    const good = await verifySslczPayment(o.tranId!, "val2", "ipn", okFetch({ status: "VALID", tran_id: o.tranId, amount: o.total.toFixed(2), currency_type: "BDT", card_type: "BKASH-BKash" }));
    expect(good.ok).toBe(true);
    const [row] = await sql`select status, payment_status from orders where id = ${o.orderId}`;
    expect(row).toMatchObject({ status: "confirmed", payment_status: "paid" });
    const again = await verifySslczPayment(o.tranId!, "val2", "redirect_success", okFetch({}));
    expect(again).toMatchObject({ ok: true, already: true });
  });
  it("holds risky transactions for manual review", async () => {
    const o = await onlineOrder();
    const r = await verifySslczPayment(o.tranId!, "v", "ipn", okFetch({ status: "VALID", tran_id: o.tranId, amount: o.total.toFixed(2), currency_type: "BDT", risk_level: "1" }));
    expect(r.ok).toBe(false);
    expect((await sql`select payment_status from orders where id = ${o.orderId}`)[0].payment_status).toBe("pending");
  });
  it("failed payments cancel the order and release stock", async () => {
    const o = await onlineOrder();
    expect(await stockOf(o.v.id)).toBe(1);
    await failSslczPayment(o.tranId!, "redirect_fail", {});
    expect(await stockOf(o.v.id)).toBe(2);
    expect((await sql`select status from orders where id = ${o.orderId}`)[0].status).toBe("cancelled");
  });
});
