"use server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { sql } from "@/lib/db";
import { getCurrentUser, clientIp } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { storeUpload } from "@/server/storage";
import { sendEmail, emailLayout } from "@/server/email";
import { email, name, phoneBD, fieldErrors, type ActionState } from "@/lib/validation";
import { revalidatePath } from "next/cache";

async function limited(key: string, n = 5, sec = 600) {
  return !(await rateLimit(`${key}:${await clientIp()}`, n, sec));
}

export async function newsletterAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (await limited("newsletter")) return { error: "Please try again later." };
  const e = email.safeParse(fd.get("email"));
  if (!e.success) return { error: "Please enter a valid email." };
  await sql`insert into newsletter_subscribers (email, locale) values (${e.data}, ${fd.get("locale") === "bn" ? "bn" : "en"}) on conflict (email) do update set status = 'subscribed'`;
  return { ok: true, message: "Thank you — you're on the list." };
}

export async function supportAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (await limited("support")) return { error: "Too many messages. Please try again later or WhatsApp us." };
  const parsed = z.object({ full_name: name, email, phone: z.string().max(20).optional(), subject: z.string().trim().min(2).max(150), message: z.string().trim().min(5, "Please write a short message").max(4000), product_id: z.string().uuid().optional().or(z.literal("")) }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const user = await getCurrentUser();
  const d = parsed.data;
  await sql`insert into support_messages (user_id, product_id, full_name, email, phone, subject, message) values (${user?.id ?? null}, ${d.product_id || null}, ${d.full_name}, ${d.email}, ${d.phone || null}, ${d.subject}, ${d.message})`;
  return { ok: true, message: "Thank you. Our stylists usually reply within one working day." };
}

const customSchema = z.object({
  full_name: name, email, phone: phoneBD,
  fabric: z.string().trim().min(2).max(60), base_color: z.string().trim().min(2).max(60),
  border_style: z.string().max(60).optional(), embroidery: z.string().max(60).optional(), pallu_design: z.string().max(60).optional(),
  blouse_design: z.string().max(80).optional(), occasion: z.string().max(60).optional(),
  budget_min: z.coerce.number().min(0).max(5_000_000).optional(), budget_max: z.coerce.number().min(0).max(5_000_000).optional(),
  needed_by: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  instructions: z.string().max(3000).optional(),
}).refine((d) => d.budget_max == null || d.budget_min == null || d.budget_max >= d.budget_min, { message: "Max budget should be at least the minimum", path: ["budget_max"] });

export async function customDesignAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (await limited("custom", 4, 3600)) return { error: "You've sent several requests recently. Please try again later." };
  const raw = Object.fromEntries([...fd.entries()].filter(([k]) => k !== "references"));
  const parsed = customSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const files = fd.getAll("references").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > 4) return { fieldErrors: { references: "Up to 4 reference images, please." } };
  let urls: string[] = [];
  try { urls = await Promise.all(files.map((f) => storeUpload(f, "references"))); }
  catch (e) { return { fieldErrors: { references: (e as Error).message } }; }
  const user = await getCurrentUser();
  const d = parsed.data;
  const number = `CR-${new Date().getFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;
  await sql`insert into custom_orders (request_number, user_id, full_name, email, phone, fabric, base_color, border_style, embroidery, pallu_design, blouse_design, occasion, budget_min, budget_max, needed_by, instructions, reference_images)
    values (${number}, ${user?.id ?? null}, ${d.full_name}, ${d.email}, ${d.phone}, ${d.fabric}, ${d.base_color}, ${d.border_style || null}, ${d.embroidery || null}, ${d.pallu_design || null}, ${d.blouse_design || null}, ${d.occasion || null}, ${d.budget_min ?? null}, ${d.budget_max ?? null}, ${d.needed_by || null}, ${d.instructions || null}, ${urls})`;
  await sendEmail(d.email, `We've received your design request ${number}`, emailLayout("Your design is with our atelier", `<p>Thank you, ${d.full_name}. Request <b>${number}</b> is with our design team. We'll respond with ideas and a quotation, usually within two working days.</p>`));
  return { ok: true, message: `Request ${number} received. Our atelier will contact you within two working days.` };
}

export async function appointmentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (await limited("appt", 4, 3600)) return { error: "Please try again later or WhatsApp us." };
  const parsed = z.object({
    full_name: name, email, phone: phoneBD,
    appointment_type: z.enum(["bridal_consultation", "styling_session", "custom_design", "boutique_visit"]),
    mode: z.enum(["in_store", "video_call"]),
    preferred_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date").refine((s) => new Date(s) >= new Date(new Date().toDateString()), "Choose a future date"),
    preferred_slot: z.enum(["11:00–12:30", "13:00–14:30", "15:00–16:30", "17:00–18:30"]),
    wedding_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
    notes: z.string().max(1500).optional(),
  }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data, user = await getCurrentUser();
  await sql`insert into appointments (user_id, full_name, email, phone, appointment_type, mode, preferred_date, preferred_slot, wedding_date, notes)
    values (${user?.id ?? null}, ${d.full_name}, ${d.email}, ${d.phone}, ${d.appointment_type}, ${d.mode}, ${d.preferred_date}, ${d.preferred_slot}, ${d.wedding_date || null}, ${d.notes || null})`;
  await sendEmail(d.email, "Your ASMÉ appointment request", emailLayout("Appointment requested", `<p>We've received your request for ${d.preferred_date} (${d.preferred_slot}). A stylist will confirm by phone or email.</p>`));
  return { ok: true, message: "Thank you — a stylist will confirm your appointment shortly." };
}

export async function reviewAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in to write a review." };
  const parsed = z.object({ product_id: z.string().uuid(), rating: z.coerce.number().int().min(1).max(5), title: z.string().trim().max(120).optional(), body: z.string().trim().min(10, "Please write at least a sentence").max(2000) }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const [bought] = await sql`select 1 from order_items oi join orders o on o.id = oi.order_id where o.user_id = ${user.id} and oi.product_id = ${d.product_id} and o.status = 'delivered' limit 1`;
  const r = await sql`insert into reviews (product_id, user_id, rating, title, body, is_verified_purchase) values (${d.product_id}, ${user.id}, ${d.rating}, ${d.title || null}, ${d.body}, ${!!bought}) on conflict (product_id, user_id) do nothing returning id`;
  if (!r.length) return { error: "You've already reviewed this saree." };
  revalidatePath("/account/reviews");
  return { ok: true, message: "Thank you! Your review will appear once our team has approved it." };
}

export async function trackOrderAction(_: ActionState, fd: FormData): Promise<ActionState & { order?: any }> {
  if (await limited("track", 15, 600)) return { error: "Too many lookups. Please try again later." };
  const num = String(fd.get("order_number") ?? "").trim().toUpperCase();
  const phone = phoneBD.safeParse(fd.get("phone"));
  if (!num || !phone.success) return { error: "Enter your order number and the phone number used at checkout." };
  const [o] = await sql`select id, order_number, status, payment_status, courier, tracking_number, created_at, total from orders where order_number = ${num} and phone = ${phone.data}`;
  if (!o) return { error: "We couldn't find an order with those details." };
  const history = await sql`select status, note, created_at from order_status_history where order_id = ${o.id} order by created_at`;
  return { ok: true, order: { ...o, id: undefined, history } };
}
