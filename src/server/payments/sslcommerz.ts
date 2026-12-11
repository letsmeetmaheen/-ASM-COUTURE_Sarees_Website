import "server-only";
import { sql } from "@/lib/db";
import { cancelOrder, sendOrderConfirmation } from "../orders";

/**
 * SSLCommerz v4 integration. One gateway covers bKash, Nagad, Rocket, Upay, cards and net banking.
 * Security model:
 *  - the browser redirect (success/fail/cancel) and the IPN are only *hints*;
 *  - a payment is marked paid ONLY after the server calls the Validation API with val_id and the
 *    response's status, tran_id, amount and currency match our own payment record.
 */
export type Fetcher = typeof fetch;

export function sslcz() {
  const sandbox = process.env.SSLCOMMERZ_SANDBOX !== "false";
  return {
    storeId: process.env.SSLCOMMERZ_STORE_ID ?? "",
    storePass: process.env.SSLCOMMERZ_STORE_PASSWORD ?? "",
    base: sandbox ? "https://sandbox.sslcommerz.com" : "https://securepay.sslcommerz.com",
    sandbox,
  };
}
export const sslczConfigured = () => !!(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD);

async function log(paymentId: string | null, event: string, payload: unknown, verified = false) {
  await sql`insert into payment_transactions (payment_id, event, verified, payload) values (${paymentId}, ${event}, ${verified}, ${sql.json(payload as never)})`;
}

export async function initSslczSession(orderId: string, f: Fetcher = fetch): Promise<{ url: string } | { error: string }> {
  const cfg = sslcz();
  if (!sslczConfigured()) return { error: "Online payment is not configured yet. Please choose Cash on Delivery." };
  const [o] = await sql`select o.*, p.id as payment_id, p.tran_id from orders o join payments p on p.order_id = o.id and p.provider = 'sslcommerz' where o.id = ${orderId}`;
  if (!o) return { error: "Order not found." };
  const site = process.env.NEXT_PUBLIC_SITE_URL!;
  const items = await sql`select count(*)::int n, string_agg(product_name, ', ') names from order_items where order_id = ${orderId}`;
  const body = new URLSearchParams({
    store_id: cfg.storeId, store_passwd: cfg.storePass,
    total_amount: Number(o.total).toFixed(2), currency: "BDT", tran_id: o.tran_id,
    success_url: `${site}/api/payments/sslcommerz/success`, fail_url: `${site}/api/payments/sslcommerz/fail`,
    cancel_url: `${site}/api/payments/sslcommerz/cancel`, ipn_url: `${site}/api/payments/sslcommerz/ipn`,
    cus_name: o.full_name, cus_email: o.email, cus_phone: o.phone, cus_add1: o.address_line, cus_city: o.district, cus_country: "Bangladesh",
    shipping_method: o.delivery_method === "pickup" ? "NO" : "Courier", num_of_item: String(items[0].n),
    ship_name: o.full_name, ship_add1: o.address_line, ship_city: o.district, ship_postcode: "1000", ship_country: "Bangladesh",
    product_name: String(items[0].names).slice(0, 250), product_category: "Saree", product_profile: "physical-goods",
    value_a: o.id,
  });
  const res = await f(`${cfg.base}/gwprocess/v4/api.php`, { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  await log(o.payment_id, "init", { status: data.status, failedreason: data.failedreason, sessionkey: data.sessionkey });
  if (data.status !== "SUCCESS" || !data.GatewayPageURL) return { error: "We couldn't start the payment. Please try again or choose Cash on Delivery." };
  return { url: data.GatewayPageURL };
}

/** Server-side verification. Idempotent: safe to call from both the redirect and the IPN. */
export async function verifySslczPayment(tranId: string, valId: string, source: "ipn" | "redirect_success" | "manual_verify", f: Fetcher = fetch) {
  const cfg = sslcz();
  const [p] = await sql`select p.*, o.id as oid, o.status as order_status from payments p join orders o on o.id = p.order_id where p.tran_id = ${tranId}`;
  if (!p) { await log(null, source, { tranId, error: "unknown tran_id" }); return { ok: false as const, reason: "unknown transaction" }; }
  if (p.status === "paid") return { ok: true as const, orderId: p.oid as string, already: true };

  const url = `${cfg.base}/validator/api/validationserverAPI.php?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(cfg.storeId)}&store_passwd=${encodeURIComponent(cfg.storePass)}&format=json`;
  const res = await f(url);
  const v = await res.json().catch(() => ({} as Record<string, string>));
  const checks = {
    status: v.status === "VALID" || v.status === "VALIDATED",
    tran: v.tran_id === tranId,
    amount: Number(v.amount).toFixed(2) === Number(p.amount).toFixed(2),
    currency: (v.currency_type ?? v.currency) === "BDT",
    risk: String(v.risk_level ?? "0") !== "1",
  };
  const verified = checks.status && checks.tran && checks.amount && checks.currency;
  await log(p.id, "validate", { source, status: v.status, tran_id: v.tran_id, amount: v.amount, currency: v.currency_type ?? v.currency, risk_level: v.risk_level, card_type: v.card_type, checks }, verified);
  if (!verified) return { ok: false as const, reason: "validation failed", orderId: p.oid as string };
  if (!checks.risk) {
    // Gateway flagged the transaction as risky: hold for manual review instead of auto-confirming.
    await sql`update orders set notes = coalesce(notes || E'\n', '') || '⚠ Payment flagged as risky by SSLCommerz — verify manually.' where id = ${p.oid}`;
    return { ok: false as const, reason: "held for review", orderId: p.oid as string };
  }
  const updated = await sql.begin(async (tx) => {
    const [locked] = await tx`select status from payments where id = ${p.id} for update`;
    if (locked.status === "paid") return false;
    await tx`update payments set status = 'paid', val_id = ${valId}, card_type = ${v.card_type ?? null}, bank_tran_id = ${v.bank_tran_id ?? null}, verified_at = now() where id = ${p.id}`;
    await tx`update orders set payment_status = 'paid', status = case when status = 'pending' then 'confirmed' else status end where id = ${p.oid}`;
    await tx`insert into order_status_history (order_id, status, note) values (${p.oid}, 'confirmed', ${`Payment verified via SSLCommerz (${v.card_type ?? "online"})`})`;
    return true;
  });
  if (updated) await sendOrderConfirmation(p.oid);
  return { ok: true as const, orderId: p.oid as string };
}

export async function failSslczPayment(tranId: string, event: "redirect_fail" | "redirect_cancel", payload: Record<string, unknown>) {
  const [p] = await sql`select p.id, p.status, p.order_id from payments p where p.tran_id = ${tranId}`;
  if (!p) return null;
  await log(p.id, event, payload);
  if (p.status !== "pending") return p.order_id as string;
  await sql`update payments set status = ${event === "redirect_cancel" ? "cancelled" : "failed"} where id = ${p.id} and status = 'pending'`;
  await cancelOrder(p.order_id, null, event === "redirect_cancel" ? "Payment cancelled by customer" : "Online payment failed").catch(() => null);
  return p.order_id as string;
}

/** Releases stock held by online orders whose payment never completed. Run from cron or admin. */
export async function expireStalePayments(minutes = 90) {
  const stale = await sql<{ order_id: string }[]>`select p.order_id from payments p join orders o on o.id = p.order_id
    where p.provider = 'sslcommerz' and p.status = 'pending' and o.status = 'pending' and p.created_at < now() - make_interval(mins => ${minutes})`;
  for (const s of stale) {
    await sql`update payments set status = 'failed' where order_id = ${s.order_id} and status = 'pending'`;
    await cancelOrder(s.order_id, null, "Payment not completed in time").catch(() => null);
  }
  return stale.length;
}
