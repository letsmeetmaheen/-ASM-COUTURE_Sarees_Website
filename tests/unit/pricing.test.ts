import { describe, it, expect } from "vitest";
import { quote, validateCoupon, tierFor, pointsFor, type CouponRow } from "../../src/lib/pricing";

const delivery = { inside_dhaka: 120, outside_dhaka: 180, express_inside_dhaka: 300, express_available_outside: false, pickup_available: true, free_over: 25000 };
const coupon = (o: Partial<CouponRow> = {}): CouponRow => ({ id: "c", code: "X", discount_type: "percent", value: 10, min_order_amount: 5000, max_discount: 3000, starts_at: null, ends_at: null, usage_limit: null, per_user_limit: 1, used_count: 0, members_only_tier: null, is_active: true, ...o });

describe("pricing", () => {
  it("charges inside/outside Dhaka delivery", () => {
    expect(quote({ lines: [{ unitPrice: 4000, quantity: 1 }], delivery, district: "Dhaka", method: "standard" }).total).toBe(4120);
    expect(quote({ lines: [{ unitPrice: 4000, quantity: 1 }], delivery, district: "Sylhet", method: "standard" }).total).toBe(4180);
  });
  it("gives free standard delivery over threshold", () => {
    expect(quote({ lines: [{ unitPrice: 30000, quantity: 1 }], delivery, district: "Khulna", method: "standard" }).delivery).toBe(0);
  });
  it("blocks express outside Dhaka", () => {
    expect(quote({ lines: [{ unitPrice: 4000, quantity: 1 }], delivery, district: "Khulna", method: "express" }).deliveryError).toMatch(/Dhaka only/);
  });
  it("applies percent coupon with cap", () => {
    const q = quote({ lines: [{ unitPrice: 50000, quantity: 1 }], coupon: coupon(), couponRequested: true, delivery, district: "Dhaka", method: "standard" });
    expect(q.discount).toBe(3000);
    expect(q.total).toBe(47000); // 47,000 ≥ free_over → free delivery
  });
  it("rejects coupon below minimum / expired / over per-user limit", () => {
    expect(validateCoupon(coupon(), 1000, {})).toMatch(/minimum/);
    expect(validateCoupon(coupon({ ends_at: "2020-01-01" }), 9000, {})).toMatch(/expired/);
    expect(validateCoupon(coupon(), 9000, { usesByCustomer: 1 })).toMatch(/already used/);
    expect(validateCoupon(coupon({ members_only_tier: "gold" }), 9000, { tier: "classic" })).toMatch(/gold/);
  });
  it("free delivery coupon zeroes delivery", () => {
    const q = quote({ lines: [{ unitPrice: 16000, quantity: 1 }], coupon: coupon({ discount_type: "free_delivery", value: 0, min_order_amount: 15000 }), couponRequested: true, delivery, district: "Rangpur", method: "standard" });
    expect(q.delivery).toBe(0); expect(q.total).toBe(16000);
  });
  it("computes tiers and points", () => {
    const tiers = [{ code: "classic", min_spend: 0 }, { code: "gold", min_spend: 50000 }, { code: "platinum", min_spend: 150000 }];
    expect(tierFor(60000, tiers)).toBe("gold");
    expect(pointsFor(28500, 1, 1.25)).toBe(356);
  });
});
