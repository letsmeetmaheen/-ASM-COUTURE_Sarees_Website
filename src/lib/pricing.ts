// Pure pricing logic — the single source of truth for totals. Used server-side only
// for order placement (never trusts client-supplied prices), and unit-tested.

export type CouponRow = {
  id: string; code: string; discount_type: "percent" | "fixed" | "free_delivery"; value: number;
  min_order_amount: number; max_discount: number | null; starts_at: Date | string | null; ends_at: Date | string | null;
  usage_limit: number | null; per_user_limit: number | null; used_count: number; members_only_tier: string | null; is_active: boolean;
};
export type DeliveryConfig = { inside_dhaka: number; outside_dhaka: number; express_inside_dhaka: number; express_available_outside: boolean; pickup_available: boolean; free_over: number | null };
export type DeliveryMethod = "standard" | "express" | "pickup";

const TIER_RANK: Record<string, number> = { classic: 0, gold: 1, platinum: 2, elite: 3 };

export function validateCoupon(c: CouponRow | null, subtotal: number, opts: { now?: Date; usesByCustomer?: number; tier?: string }): string | null {
  if (!c) return "This code isn't valid.";
  const now = opts.now ?? new Date();
  if (!c.is_active) return "This code is no longer active.";
  if (c.starts_at && new Date(c.starts_at) > now) return "This code isn't active yet.";
  if (c.ends_at && new Date(c.ends_at) < now) return "This code has expired.";
  if (subtotal < Number(c.min_order_amount)) return `This code needs a minimum order of ৳${Number(c.min_order_amount).toLocaleString("en-IN")}.`;
  if (c.usage_limit != null && c.used_count >= c.usage_limit) return "This code has reached its usage limit.";
  if (c.per_user_limit != null && (opts.usesByCustomer ?? 0) >= c.per_user_limit) return "You've already used this code.";
  if (c.members_only_tier && TIER_RANK[opts.tier ?? "classic"] < TIER_RANK[c.members_only_tier]) return `This code is reserved for ${c.members_only_tier} members and above.`;
  return null;
}

export function deliveryCharge(cfg: DeliveryConfig, district: string, method: DeliveryMethod, discountedSubtotal: number): { charge: number; error?: string } {
  const inside = district.trim().toLowerCase() === "dhaka";
  if (method === "pickup") return cfg.pickup_available ? { charge: 0 } : { charge: 0, error: "Boutique pickup is currently unavailable." };
  if (method === "express") {
    if (!inside && !cfg.express_available_outside) return { charge: 0, error: "Express delivery is available inside Dhaka only." };
    return { charge: cfg.express_inside_dhaka };
  }
  if (cfg.free_over != null && discountedSubtotal >= cfg.free_over) return { charge: 0 };
  return { charge: inside ? cfg.inside_dhaka : cfg.outside_dhaka };
}

export type Quote = { subtotal: number; discount: number; delivery: number; total: number; couponError: string | null; deliveryError: string | null; freeDelivery: boolean };

export function quote(params: {
  lines: { unitPrice: number; quantity: number }[]; coupon?: CouponRow | null; couponRequested?: boolean;
  usesByCustomer?: number; tier?: string; delivery: DeliveryConfig; district: string; method: DeliveryMethod; now?: Date;
}): Quote {
  const subtotal = params.lines.reduce((s, l) => s + Math.round(l.unitPrice) * l.quantity, 0);
  let discount = 0, couponError: string | null = null, freeDelivery = false;
  if (params.couponRequested) {
    couponError = validateCoupon(params.coupon ?? null, subtotal, { now: params.now, usesByCustomer: params.usesByCustomer, tier: params.tier });
    if (!couponError && params.coupon) {
      const c = params.coupon;
      if (c.discount_type === "percent") discount = Math.round((subtotal * Number(c.value)) / 100);
      else if (c.discount_type === "fixed") discount = Math.round(Number(c.value));
      else freeDelivery = true;
      if (c.max_discount != null) discount = Math.min(discount, Number(c.max_discount));
      discount = Math.min(discount, subtotal);
    }
  }
  const d = deliveryCharge(params.delivery, params.district, params.method, subtotal - discount);
  const delivery = freeDelivery && params.method !== "express" ? 0 : d.charge;
  return { subtotal, discount, delivery, total: subtotal - discount + delivery, couponError, deliveryError: d.error ?? null, freeDelivery };
}

export function tierFor(lifetimeSpend: number, tiers: { code: string; min_spend: number }[]) {
  return [...tiers].sort((a, b) => b.min_spend - a.min_spend).find((t) => lifetimeSpend >= t.min_spend)?.code ?? "classic";
}
export function pointsFor(amount: number, pointsPer100: number, multiplier: number) {
  return Math.floor((amount / 100) * pointsPer100 * multiplier);
}
