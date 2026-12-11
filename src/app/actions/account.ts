"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { requireUser, verifyPassword, hashPassword } from "@/server/auth";
import { cancelOrder, OrderError } from "@/server/orders";
import { BD_DISTRICTS } from "@/lib/format";
import { name, phoneBD, password, fieldErrors, type ActionState } from "@/lib/validation";

export async function updateProfileAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = z.object({ full_name: name, phone: phoneBD.optional().or(z.literal("")), birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")), preferred_locale: z.enum(["en", "bn"]), marketing: z.string().optional() }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  await sql`update profiles set full_name = ${d.full_name}, phone = ${d.phone || null}, birthday = ${d.birthday || null}, preferred_locale = ${d.preferred_locale}, marketing_opt_in = ${d.marketing === "on"} where user_id = ${user.id}`;
  revalidatePath("/account");
  return { ok: true, message: "Profile saved." };
}

export async function changePasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = z.object({ current: z.string().min(1), password }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const [u] = await sql`select password_hash from users where id = ${user.id}`;
  if (!(await verifyPassword(parsed.data.current, u.password_hash))) return { fieldErrors: { current: "Current password is incorrect" } };
  await sql`update users set password_hash = ${await hashPassword(parsed.data.password)} where id = ${user.id}`;
  return { ok: true, message: "Password updated." };
}

const addressSchema = z.object({ id: z.string().uuid().optional().or(z.literal("")), label: z.string().trim().min(1).max(30), full_name: name, phone: phoneBD, district: z.string().refine((d) => BD_DISTRICTS.includes(d), "Choose a district"), area: z.string().trim().min(2).max(80), address_line: z.string().trim().min(6).max(300), is_default: z.string().optional() });

export async function saveAddressAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = addressSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data, def = d.is_default === "on";
  await sql.begin(async (tx) => {
    if (def) await tx`update addresses set is_default = false where user_id = ${user.id}`;
    if (d.id) await tx`update addresses set label = ${d.label}, full_name = ${d.full_name}, phone = ${d.phone}, district = ${d.district}, area = ${d.area}, address_line = ${d.address_line}, is_default = ${def} where id = ${d.id} and user_id = ${user.id}`;
    else await tx`insert into addresses (user_id, label, full_name, phone, district, area, address_line, is_default) values (${user.id}, ${d.label}, ${d.full_name}, ${d.phone}, ${d.district}, ${d.area}, ${d.address_line}, ${def})`;
  });
  revalidatePath("/account/addresses");
  return { ok: true, message: "Address saved." };
}
export async function deleteAddressAction(id: string) {
  const user = await requireUser();
  await sql`delete from addresses where id = ${id} and user_id = ${user.id}`;
  revalidatePath("/account/addresses");
}
export async function cancelMyOrderAction(orderId: string) {
  const user = await requireUser();
  const [o] = await sql`select id from orders where id = ${orderId} and user_id = ${user.id}`;
  if (!o) return { error: "Order not found." };
  try { await cancelOrder(orderId, user.id, "Cancelled by customer", { byCustomer: true }); }
  catch (e) { return { error: e instanceof OrderError ? e.message : "Couldn't cancel this order." }; }
  revalidatePath(`/account/orders/${orderId}`);
  return { ok: true };
}
export async function requestReturnAction(orderId: string) {
  const user = await requireUser();
  const r = await sql`update orders set status = 'return_requested' where id = ${orderId} and user_id = ${user.id} and status = 'delivered' and delivered_at > now() - interval '7 days' returning id`;
  if (!r.length) return { error: "This order isn't eligible for return (7-day window after delivery)." };
  await sql`insert into order_status_history (order_id, status, note, actor_id) values (${orderId}, 'return_requested', 'Return requested by customer', ${user.id})`;
  revalidatePath(`/account/orders/${orderId}`);
  return { ok: true };
}
export async function markNotificationsReadAction() {
  const user = await requireUser();
  await sql`update notifications set read_at = now() where user_id = ${user.id} and read_at is null`;
  revalidatePath("/account/notifications");
}
