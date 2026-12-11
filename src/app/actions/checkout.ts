"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { getCartId } from "@/server/cart";
import { placeOrder, previewQuote, sendOrderConfirmation, OrderError } from "@/server/orders";
import { initSslczSession } from "@/server/payments/sslcommerz";
import { rateLimit } from "@/server/rate-limit";
import { clientIp } from "@/server/auth";
import { sql } from "@/lib/db";
import { BD_DISTRICTS } from "@/lib/format";
import { email, name, phoneBD, fieldErrors, type ActionState } from "@/lib/validation";

const schema = z.object({
  full_name: name, phone: phoneBD, email,
  district: z.string().refine((d) => BD_DISTRICTS.includes(d), "Choose your district"),
  area: z.string().trim().min(2, "Enter your area / thana").max(80),
  address_line: z.string().trim().min(6, "Enter your full address").max(300),
  delivery_method: z.enum(["standard", "express", "pickup"]),
  payment_method: z.enum(["cod", "sslcommerz"]),
  notes: z.string().trim().max(500).optional(),
  coupon_code: z.string().trim().max(32).optional(),
  save_address: z.string().optional(),
});

export async function quoteAction(input: { district: string; method: "standard" | "express" | "pickup"; coupon_code?: string; email?: string }) {
  const cartId = await getCartId(false);
  if (!cartId) return null;
  const user = await getCurrentUser();
  const { q } = await previewQuote(cartId, input, user);
  return q;
}

export async function placeOrderAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await rateLimit(`checkout:${await clientIp()}`, 10, 600))) return { error: "Too many attempts. Please wait a few minutes." };
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const cartId = await getCartId(false);
  if (!cartId) return { error: "Your bag is empty." };
  const user = await getCurrentUser();
  let placed;
  try {
    placed = await placeOrder(cartId, { ...d, coupon_code: d.coupon_code || undefined }, user);
  } catch (e) {
    if (e instanceof OrderError) return { error: e.message };
    console.error(e);
    return { error: "Something went wrong placing your order. Nothing was charged — please try again." };
  }
  if (user && d.save_address === "on") {
    const [{ n }] = await sql<{ n: number }[]>`select count(*)::int n from addresses where user_id = ${user.id}`;
    await sql`insert into addresses (user_id, full_name, phone, district, area, address_line, is_default) values (${user.id}, ${d.full_name}, ${d.phone}, ${d.district}, ${d.area}, ${d.address_line}, ${n === 0})`;
  }
  if (d.payment_method === "cod") {
    await sendOrderConfirmation(placed.orderId);
    redirect(`/checkout/complete/${placed.orderId}`);
  }
  const s = await initSslczSession(placed.orderId);
  if ("error" in s) redirect(`/checkout/complete/${placed.orderId}?payment_error=1`);
  redirect(s.url);
}

export async function retryPaymentAction(orderId: string) {
  const r = await initSslczSession(orderId);
  if ("url" in r) redirect(r.url);
  return r;
}
