import "server-only";
import { randomBytes } from "node:crypto";
import type postgres from "postgres";
import { sql } from "@/lib/db";
import { quote, pointsFor, tierFor, type CouponRow, type DeliveryMethod } from "@/lib/pricing";
import { getCartLines } from "./cart";
import { getSetting, type DeliverySettings, type LoyaltySettings } from "./settings";
import { sendEmail, emailLayout } from "./email";
import { bdt, ORDER_STATUS_LABEL } from "@/lib/format";

type Tx = postgres.TransactionSql;
export class OrderError extends Error {}

export type CheckoutInput = {
  full_name: string; phone: string; email: string; district: string; area: string; address_line: string;
  delivery_method: DeliveryMethod; notes?: string; payment_method: "cod" | "sslcommerz"; coupon_code?: string;
};

async function couponUses(tx: Tx | postgres.Sql, couponId: string, email: string, userId: string | null) {
  const [r] = await tx<{ n: number }[]>`select count(*)::int as n from coupon_redemptions
    where coupon_id = ${couponId} and (email = ${email} or (${userId}::uuid is not null and user_id = ${userId}))`;
  return r.n;
}

/** Quote for the checkout page — read-only, same logic as placement. */
export async function previewQuote(cartId: string, input: { district: string; method: DeliveryMethod; coupon_code?: string; email?: string }, user: { id: string; membership_tier: string } | null) {
  const lines = await getCartLines(cartId);
  const delivery = await getSetting<DeliverySettings>("delivery");
  let coupon: CouponRow | null = null, uses = 0;
  if (input.coupon_code) {
    [coupon] = await sql<CouponRow[]>`select * from coupons where code = ${input.coupon_code.trim()}`;
    if (coupon && (input.email || user)) uses = await couponUses(sql, coupon.id, input.email ?? "", user?.id ?? null);
  }
  return { lines, q: quote({ lines: lines.map((l) => ({ unitPrice: l.unit_price, quantity: l.quantity })), coupon, couponRequested: !!input.coupon_code, usesByCustomer: uses, tier: user?.membership_tier, delivery, district: input.district || "Dhaka", method: input.method }) };
}

/**
 * Places an order atomically: locks variant rows, re-reads prices from the DB, validates stock
 * and coupon, decrements inventory, and records everything. Nothing from the browser is trusted
 * except the cart reference and the shipping form.
 */
export async function placeOrder(cartId: string, input: CheckoutInput, user: { id: string; membership_tier: string } | null) {
  const delivery = await getSetting<DeliverySettings>("delivery");
  return sql.begin(async (tx) => {
    const lines = await getCartLines(cartId, tx, true);
    if (!lines.length) throw new OrderError("Your bag is empty.");
    for (const l of lines) {
      if (!l.available) throw new OrderError(`${l.name} (${l.color_name}) is no longer available. Please remove it from your bag.`);
      if (l.stock < l.quantity) throw new OrderError(l.stock === 0 ? `${l.name} (${l.color_name}) has just sold out.` : `Only ${l.stock} of ${l.name} (${l.color_name}) left — please update your bag.`);
    }
    let coupon: CouponRow | null = null, uses = 0;
    if (input.coupon_code) {
      [coupon] = await tx<CouponRow[]>`select * from coupons where code = ${input.coupon_code.trim()} for update`;
      if (coupon) uses = await couponUses(tx, coupon.id, input.email, user?.id ?? null);
    }
    const q = quote({ lines: lines.map((l) => ({ unitPrice: l.unit_price, quantity: l.quantity })), coupon, couponRequested: !!input.coupon_code, usesByCustomer: uses, tier: user?.membership_tier, delivery, district: input.district, method: input.delivery_method });
    if (q.couponError) throw new OrderError(q.couponError);
    if (q.deliveryError) throw new OrderError(q.deliveryError);

    const [{ n }] = await tx<{ n: string }[]>`select nextval('order_number_seq')::text as n`;
    const orderNumber = `AC${n}`;
    const isCod = input.payment_method === "cod";
    const [order] = await tx<{ id: string }[]>`
      insert into orders (order_number, user_id, email, full_name, phone, district, area, address_line, delivery_method, notes,
        subtotal, discount, delivery_charge, total, coupon_id, coupon_code, payment_method, payment_status, status)
      values (${orderNumber}, ${user?.id ?? null}, ${input.email}, ${input.full_name}, ${input.phone}, ${input.district}, ${input.area},
        ${input.address_line}, ${input.delivery_method}, ${input.notes || null}, ${q.subtotal}, ${q.discount}, ${q.delivery}, ${q.total},
        ${coupon && !q.couponError ? coupon.id : null}, ${coupon ? coupon.code : null}, ${input.payment_method},
        ${isCod ? "unpaid" : "pending"}, 'pending')
      returning id`;

    for (const l of lines) {
      await tx`insert into order_items (order_id, product_id, variant_id, product_name, color_name, sku, image_url, unit_price, quantity, line_total)
        values (${order.id}, ${l.product_id}, ${l.variant_id}, ${l.name}, ${l.color_name}, ${l.sku}, ${l.image_url}, ${l.unit_price}, ${l.quantity}, ${l.unit_price * l.quantity})`;
      const upd = await tx<{ stock: number }[]>`update product_variants set stock = stock - ${l.quantity} where id = ${l.variant_id} and stock >= ${l.quantity} returning stock`;
      if (!upd.length) throw new OrderError(`${l.name} (${l.color_name}) has just sold out.`);
      await tx`insert into inventory_movements (variant_id, change, stock_after, reason, reference, actor_id)
        values (${l.variant_id}, ${-l.quantity}, ${upd[0].stock}, 'order', ${orderNumber}, ${user?.id ?? null})`;
    }
    if (coupon && !q.couponError) {
      await tx`insert into coupon_redemptions (coupon_id, order_id, user_id, email, amount) values (${coupon.id}, ${order.id}, ${user?.id ?? null}, ${input.email}, ${q.discount})`;
      await tx`update coupons set used_count = used_count + 1 where id = ${coupon.id}`;
    }
    const tranId = isCod ? null : `${orderNumber}-${randomBytes(4).toString("hex")}`;
    const [payment] = await tx<{ id: string }[]>`insert into payments (order_id, provider, amount, status, tran_id)
      values (${order.id}, ${input.payment_method}, ${q.total}, 'pending', ${tranId}) returning id`;
    await tx`insert into order_status_history (order_id, status, note, actor_id) values (${order.id}, 'pending', ${isCod ? "Order placed — cash on delivery" : "Order placed — awaiting online payment"}, ${user?.id ?? null})`;
    await tx`delete from cart_items where cart_id = ${cartId}`;
    if (user) await tx`insert into notifications (user_id, title, body, link) values (${user.id}, ${`Order ${orderNumber} placed`}, ${`Thank you — we've received your order for ${bdt(q.total)}.`}, ${`/account/orders/${order.id}`})`;
    return { orderId: order.id, orderNumber, total: q.total, paymentId: payment.id, tranId };
  });
}

export async function sendOrderConfirmation(orderId: string) {
  const [o] = await sql`select * from orders where id = ${orderId}`;
  if (!o) return;
  const items = await sql`select product_name, color_name, quantity, line_total from order_items where order_id = ${orderId}`;
  const rows = items.map((i) => `<tr><td style="padding:6px 0">${i.product_name} — ${i.color_name} × ${i.quantity}</td><td style="text-align:right">${bdt(i.line_total)}</td></tr>`).join("");
  await sendEmail(o.email, `Your ASMÉ COUTURE order ${o.order_number}`, emailLayout(`Thank you, ${o.full_name.split(" ")[0]}.`,
    `<p>We've received order <b>${o.order_number}</b>.</p><table style="width:100%;font-size:14px">${rows}
     <tr><td style="padding-top:12px">Delivery</td><td style="text-align:right">${bdt(o.delivery_charge)}</td></tr>
     ${Number(o.discount) ? `<tr><td>Discount</td><td style="text-align:right">−${bdt(o.discount)}</td></tr>` : ""}
     <tr><td><b>Total</b></td><td style="text-align:right"><b>${bdt(o.total)}</b></td></tr></table>
     <p>Payment: ${o.payment_method === "cod" ? "Cash on delivery" : "Online (SSLCommerz)"}</p>`));
}

const RESTORABLE = ["pending", "confirmed", "processing"];

async function restoreStock(tx: Tx, orderId: string, orderNumber: string, reason: "order_cancelled" | "return", actorId: string | null) {
  const items = await tx<{ variant_id: string | null; quantity: number }[]>`select variant_id, quantity from order_items where order_id = ${orderId} and variant_id is not null order by variant_id`;
  for (const it of items) {
    const [v] = await tx<{ stock: number }[]>`update product_variants set stock = stock + ${it.quantity} where id = ${it.variant_id} returning stock`;
    if (v) await tx`insert into inventory_movements (variant_id, change, stock_after, reason, reference, actor_id) values (${it.variant_id}, ${it.quantity}, ${v.stock}, ${reason}, ${orderNumber}, ${actorId})`;
  }
  await tx`update orders set stock_restored = true where id = ${orderId}`;
}

export async function cancelOrder(orderId: string, actorId: string | null, reason: string, opts: { byCustomer?: boolean } = {}) {
  return sql.begin(async (tx) => {
    const [o] = await tx`select * from orders where id = ${orderId} for update`;
    if (!o) throw new OrderError("Order not found.");
    if (o.status === "cancelled") return { ok: true };
    const allowed = opts.byCustomer ? ["pending"] : RESTORABLE;
    if (!allowed.includes(o.status)) throw new OrderError(opts.byCustomer ? "This order is already being prepared — please contact us to cancel." : `Orders that are ${o.status} can't be cancelled. Use returns instead.`);
    if (!o.stock_restored) await restoreStock(tx, o.id, o.order_number, "order_cancelled", actorId);
    if (o.coupon_id) {
      const del = await tx`delete from coupon_redemptions where order_id = ${o.id} returning id`;
      if (del.length) await tx`update coupons set used_count = greatest(0, used_count - 1) where id = ${o.coupon_id}`;
    }
    await tx`update payments set status = 'cancelled' where order_id = ${o.id} and status = 'pending'`;
    const newPay = o.payment_status === "paid" ? "paid" : o.payment_status === "pending" ? "failed" : o.payment_status;
    await tx`update orders set status = 'cancelled', cancel_reason = ${reason}, payment_status = ${newPay} where id = ${o.id}`;
    if (o.payment_status === "paid") await tx`insert into refunds (order_id, amount, reason, status, actor_id) values (${o.id}, ${o.total}, ${"Cancellation: " + reason}, 'requested', ${actorId})`;
    await tx`insert into order_status_history (order_id, status, note, actor_id) values (${o.id}, 'cancelled', ${reason}, ${actorId})`;
    if (o.user_id) await tx`insert into notifications (user_id, title, body, link) values (${o.user_id}, ${`Order ${o.order_number} cancelled`}, ${reason}, ${`/account/orders/${o.id}`})`;
    return { ok: true, refundNeeded: o.payment_status === "paid" };
  });
}

const TRANSITIONS: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["return_requested", "returned"],
  return_requested: ["returned", "delivered"],
  returned: [],
  cancelled: [],
};
export const allowedNextStatuses = (s: string) => TRANSITIONS[s] ?? [];

export async function updateOrderStatus(orderId: string, next: string, actorId: string, opts: { note?: string; courier?: string; tracking?: string; restock?: boolean } = {}) {
  if (next === "cancelled") return cancelOrder(orderId, actorId, opts.note || "Cancelled by ASMÉ COUTURE");
  const loyalty = await getSetting<LoyaltySettings>("loyalty");
  const result = await sql.begin(async (tx) => {
    const [o] = await tx`select * from orders where id = ${orderId} for update`;
    if (!o) throw new OrderError("Order not found.");
    if (!allowedNextStatuses(o.status).includes(next)) throw new OrderError(`Can't move an order from ${o.status} to ${next}.`);
    if (next === "confirmed" && o.payment_method === "sslcommerz" && o.payment_status !== "paid")
      throw new OrderError("Online payment hasn't been verified yet. Verify the payment before confirming.");
    await tx`update orders set status = ${next},
      courier = coalesce(${opts.courier || null}, courier), tracking_number = coalesce(${opts.tracking || null}, tracking_number),
      delivered_at = case when ${next} = 'delivered' then now() else delivered_at end where id = ${o.id}`;
    if (next === "delivered" && o.payment_method === "cod" && o.payment_status !== "paid") {
      await tx`update orders set payment_status = 'paid' where id = ${o.id}`;
      await tx`update payments set status = 'paid', verified_at = now() where order_id = ${o.id} and provider = 'cod'`;
    }
    if (next === "delivered" && o.user_id && !o.points_awarded) {
      const [p] = await tx`select lifetime_spend, membership_tier from profiles where user_id = ${o.user_id} for update`;
      const tier = loyalty.tiers.find((t) => t.code === p.membership_tier) ?? loyalty.tiers[0];
      const pts = pointsFor(Number(o.total) - Number(o.delivery_charge), loyalty.points_per_100_bdt, tier.multiplier);
      const lifetime = Number(p.lifetime_spend) + Number(o.total);
      const newTier = tierFor(lifetime, loyalty.tiers);
      await tx`update profiles set loyalty_points = loyalty_points + ${pts}, lifetime_spend = ${lifetime}, membership_tier = ${newTier} where user_id = ${o.user_id}`;
      if (pts > 0) await tx`insert into loyalty_transactions (user_id, points, reason, order_id, note) values (${o.user_id}, ${pts}, 'purchase', ${o.id}, ${`Order ${o.order_number}`})`;
      await tx`update orders set points_awarded = ${pts} where id = ${o.id}`;
      if (newTier !== p.membership_tier) await tx`insert into notifications (user_id, title, body, link) values (${o.user_id}, 'Welcome to a new tier', ${`You are now an ASMÉ Privilege ${newTier[0].toUpperCase() + newTier.slice(1)} member.`}, '/account/privilege')`;
    }
    if (next === "returned") {
      if (opts.restock && !o.stock_restored) await restoreStock(tx, o.id, o.order_number, "return", actorId);
      if (o.points_awarded > 0 && o.user_id) {
        await tx`update profiles set loyalty_points = greatest(0, loyalty_points - ${o.points_awarded}), lifetime_spend = greatest(0, lifetime_spend - ${o.total}) where user_id = ${o.user_id}`;
        await tx`insert into loyalty_transactions (user_id, points, reason, order_id, note) values (${o.user_id}, ${-o.points_awarded}, 'reversal', ${o.id}, 'Order returned')`;
        await tx`update orders set points_awarded = 0 where id = ${o.id}`;
      }
      if (o.payment_status === "paid") await tx`insert into refunds (order_id, amount, reason, status, actor_id) values (${o.id}, ${o.total}, 'Return', 'requested', ${actorId})`;
    }
    await tx`insert into order_status_history (order_id, status, note, actor_id) values (${o.id}, ${next}, ${opts.note || null}, ${actorId})`;
    if (o.user_id) await tx`insert into notifications (user_id, title, body, link) values (${o.user_id}, ${`Order ${o.order_number}: ${ORDER_STATUS_LABEL[next]}`}, ${opts.tracking ? `Tracking: ${opts.courier ?? ""} ${opts.tracking}` : `Your order is now ${ORDER_STATUS_LABEL[next].toLowerCase()}.`}, ${`/account/orders/${o.id}`})`;
    return { email: o.email as string, number: o.order_number as string, name: o.full_name as string };
  });
  if (["shipped", "delivered"].includes(next)) {
    await sendEmail(result.email, `Order ${result.number}: ${ORDER_STATUS_LABEL[next]}`, emailLayout(ORDER_STATUS_LABEL[next], `<p>Dear ${result.name}, your order ${result.number} is now <b>${ORDER_STATUS_LABEL[next].toLowerCase()}</b>.${opts.tracking ? ` Courier: ${opts.courier ?? ""} — tracking ${opts.tracking}.` : ""}</p>`));
  }
  return { ok: true };
}
