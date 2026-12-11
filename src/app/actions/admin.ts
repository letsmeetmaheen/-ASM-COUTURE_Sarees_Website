"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sql } from "@/lib/db";
import { requireAdmin, requireStaff } from "@/server/auth";
import { audit } from "@/server/audit";
import { storeUpload } from "@/server/storage";
import { updateOrderStatus, OrderError } from "@/server/orders";
import { verifySslczPayment } from "@/server/payments/sslcommerz";
import { sendEmail, emailLayout } from "@/server/email";
import { fieldErrors, type ActionState } from "@/lib/validation";

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes");
const money = z.coerce.number().positive().max(10_000_000);
const optMoney = z.union([z.literal(""), z.coerce.number().positive().max(10_000_000)]).optional().transform((v) => (v === "" || v === undefined ? null : v));
const bool = (v: FormDataEntryValue | null) => v === "on" || v === "true";

// ─── Products ───────────────────────────────────────────────────────
const productSchema = z.object({
  name: z.string().trim().min(2).max(120), slug, sku_base: z.string().trim().min(3).max(40),
  category_id: z.string().uuid("Choose a category"), short_description: z.string().max(300).optional(), description: z.string().max(5000).optional(),
  story: z.string().max(3000).optional(), fabric: z.string().trim().min(2).max(80), weave: z.string().max(80).optional(), origin: z.string().max(120).optional(),
  occasions: z.string().optional(), length_m: optMoney, width_m: optMoney, weight_g: optMoney, blouse_info: z.string().max(500).optional(),
  care_instructions: z.string().max(1000).optional(), base_price: money, compare_at_price: optMoney, limited_edition_size: optMoney,
  status: z.enum(["draft", "active", "archived"]), video_url: z.string().max(500).optional(), meta_title: z.string().max(120).optional(), meta_description: z.string().max(300).optional(),
}).refine((d) => d.compare_at_price == null || d.compare_at_price > d.base_price, { message: "Compare-at price must be higher than the price", path: ["compare_at_price"] });

export async function saveProductAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAdmin();
  const parsed = productSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), error: "Please fix the highlighted fields." };
  const d = parsed.data, id = (fd.get("id") as string) || null;
  const occasions = (d.occasions ?? "").split(",").map((s) => s.trim().toLowerCase().replace(/\s+/g, "-")).filter(Boolean);
  const flags = { is_new: bool(fd.get("is_new")), is_bestseller: bool(fd.get("is_bestseller")), is_limited: bool(fd.get("is_limited")), is_featured: bool(fd.get("is_featured")), blouse_included: bool(fd.get("blouse_included")) };
  const collections = fd.getAll("collections").map(String).filter((c) => z.string().uuid().safeParse(c).success);
  let videoUrl = d.video_url || null;
  const video = fd.get("video_file");
  if (video instanceof File && video.size > 0) {
    try { videoUrl = await storeUpload(video, "products", true); } catch (e) { return { fieldErrors: { video_file: (e as Error).message } }; }
  }
  try {
    const pid = await sql.begin(async (tx) => {
      const vals = { ...d, occasions, ...flags, video_url: videoUrl, short_description: d.short_description || null, meta_title: d.meta_title || null, meta_description: d.meta_description || null };
      let pid = id;
      if (id) {
        await tx`update products set name=${vals.name}, slug=${vals.slug}, sku_base=${vals.sku_base}, category_id=${vals.category_id}, short_description=${vals.short_description}, description=${vals.description ?? null}, story=${vals.story ?? null},
          fabric=${vals.fabric}, weave=${vals.weave ?? null}, origin=${vals.origin ?? null}, occasions=${occasions}, length_m=${vals.length_m}, width_m=${vals.width_m}, weight_g=${vals.weight_g}, blouse_included=${flags.blouse_included},
          blouse_info=${vals.blouse_info ?? null}, care_instructions=${vals.care_instructions ?? null}, base_price=${vals.base_price}, compare_at_price=${vals.compare_at_price}, is_new=${flags.is_new}, is_bestseller=${flags.is_bestseller},
          is_limited=${flags.is_limited}, limited_edition_size=${vals.limited_edition_size}, is_featured=${flags.is_featured}, status=${vals.status}, video_url=${videoUrl}, meta_title=${vals.meta_title}, meta_description=${vals.meta_description}
          where id = ${id}`;
      } else {
        const [r] = await tx`insert into products (name, slug, sku_base, category_id, short_description, description, story, fabric, weave, origin, occasions, length_m, width_m, weight_g, blouse_included, blouse_info, care_instructions, base_price, compare_at_price, is_new, is_bestseller, is_limited, limited_edition_size, is_featured, status, video_url, meta_title, meta_description)
          values (${vals.name}, ${vals.slug}, ${vals.sku_base}, ${vals.category_id}, ${vals.short_description}, ${vals.description ?? null}, ${vals.story ?? null}, ${vals.fabric}, ${vals.weave ?? null}, ${vals.origin ?? null}, ${occasions}, ${vals.length_m}, ${vals.width_m}, ${vals.weight_g}, ${flags.blouse_included}, ${vals.blouse_info ?? null}, ${vals.care_instructions ?? null}, ${vals.base_price}, ${vals.compare_at_price}, ${flags.is_new}, ${flags.is_bestseller}, ${flags.is_limited}, ${vals.limited_edition_size}, ${flags.is_featured}, ${vals.status}, ${videoUrl}, ${vals.meta_title}, ${vals.meta_description})
          returning id`;
        pid = r.id;
      }
      await tx`delete from product_collections where product_id = ${pid}`;
      for (const c of collections) await tx`insert into product_collections values (${pid}, ${c}) on conflict do nothing`;
      return pid!;
    });
    await audit(user.id, id ? "product.update" : "product.create", "product", pid, { name: d.name, price: d.base_price, status: d.status });
    revalidatePath("/", "layout");
    if (!id) redirect(`/admin/products/${pid}?created=1`);
    return { ok: true, message: "Product saved." };
  } catch (e: any) {
    if (e?.code === "23505") return { error: e.detail?.includes("slug") ? "That URL slug is already used." : "That SKU is already used." };
    throw e;
  }
}

export async function deleteProductAction(id: string) {
  const user = await requireAdmin();
  const [{ n }] = await sql`select count(*)::int n from order_items where product_id = ${id}`;
  if (n > 0) { await sql`update products set status = 'archived' where id = ${id}`; await audit(user.id, "product.archive", "product", id); }
  else { await sql`delete from products where id = ${id}`; await audit(user.id, "product.delete", "product", id); }
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

const variantSchema = z.object({ product_id: z.string().uuid(), id: z.string().uuid().optional().or(z.literal("")), sku: z.string().trim().min(3).max(60), color_name: z.string().trim().min(2).max(60), color_hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/), price_override: optMoney, low_stock_threshold: z.coerce.number().int().min(0).max(100), initial_stock: z.coerce.number().int().min(0).max(10000).optional() });
export async function saveVariantAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAdmin();
  const parsed = variantSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data, active = bool(fd.get("is_active")) || !d.id;
  try {
    await sql.begin(async (tx) => {
      if (d.id) await tx`update product_variants set sku=${d.sku}, color_name=${d.color_name}, color_hex=${d.color_hex}, price_override=${d.price_override}, low_stock_threshold=${d.low_stock_threshold}, is_active=${active} where id=${d.id} and product_id=${d.product_id}`;
      else {
        const [v] = await tx`insert into product_variants (product_id, sku, color_name, color_hex, price_override, low_stock_threshold, stock, sort_order) values (${d.product_id}, ${d.sku}, ${d.color_name}, ${d.color_hex}, ${d.price_override}, ${d.low_stock_threshold}, ${d.initial_stock ?? 0}, (select coalesce(max(sort_order),0)+1 from product_variants where product_id = ${d.product_id})) returning id, stock`;
        if (v.stock > 0) await tx`insert into inventory_movements (variant_id, change, stock_after, reason, actor_id, note) values (${v.id}, ${v.stock}, ${v.stock}, 'initial', ${user.id}, 'New variant')`;
      }
    });
  } catch (e: any) { if (e?.code === "23505") return { error: "SKU or colour name already exists." }; throw e; }
  await audit(user.id, d.id ? "variant.update" : "variant.create", "product", d.product_id, { sku: d.sku });
  revalidatePath(`/admin/products/${d.product_id}`);
  return { ok: true, message: "Variant saved." };
}

export async function adjustStockAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireStaff();
  const parsed = z.object({ variant_id: z.string().uuid(), change: z.coerce.number().int().refine((n) => n !== 0, "Enter a non-zero change"), reason: z.enum(["restock", "adjustment", "damaged", "return"]), note: z.string().max(300).optional() }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const r = await sql.begin(async (tx) => {
    const [v] = await tx`update product_variants set stock = stock + ${d.change} where id = ${d.variant_id} and stock + ${d.change} >= 0 returning stock, product_id`;
    if (!v) return null;
    await tx`insert into inventory_movements (variant_id, change, stock_after, reason, actor_id, note) values (${d.variant_id}, ${d.change}, ${v.stock}, ${d.reason}, ${user.id}, ${d.note || null})`;
    return v;
  });
  if (!r) return { error: "Stock can't go below zero." };
  await audit(user.id, "inventory.adjust", "variant", d.variant_id, { change: d.change, reason: d.reason });
  revalidatePath("/admin/inventory"); revalidatePath(`/admin/products/${r.product_id}`);
  return { ok: true, message: `Stock updated — now ${r.stock}.` };
}

export async function uploadImagesAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAdmin();
  const productId = z.string().uuid().parse(fd.get("product_id"));
  const variantId = (fd.get("variant_id") as string) || null;
  const kind = z.enum(["drape", "body", "border", "pallu", "detail", "blouse", "model"]).parse(fd.get("kind") ?? "drape");
  const files = fd.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return { error: "Choose at least one image." };
  if (files.length > 12) return { error: "Up to 12 images at a time." };
  const [p] = await sql`select name from products where id = ${productId}`;
  try {
    for (const f of files) {
      const url = await storeUpload(f, "products");
      await sql`insert into product_images (product_id, variant_id, url, alt, kind, sort_order) values (${productId}, ${variantId}, ${url}, ${`${p.name} — ${kind}`}, ${kind}, (select coalesce(max(sort_order),0)+1 from product_images where product_id = ${productId}))`;
    }
  } catch (e) { return { error: (e as Error).message }; }
  await audit(user.id, "product.images.upload", "product", productId, { count: files.length });
  revalidatePath(`/admin/products/${productId}`); revalidatePath("/", "layout");
  return { ok: true, message: `${files.length} image(s) uploaded.` };
}
export async function deleteImageAction(id: string) {
  const user = await requireAdmin();
  const [r] = await sql`delete from product_images where id = ${id} returning product_id`;
  if (r) { await audit(user.id, "product.image.delete", "product", r.product_id); revalidatePath(`/admin/products/${r.product_id}`); }
}
export async function moveImageAction(id: string, dir: -1 | 1) {
  await requireAdmin();
  const [img] = await sql`select product_id, sort_order from product_images where id = ${id}`;
  if (!img) return;
  const [other] = dir < 0
    ? await sql`select id, sort_order from product_images where product_id = ${img.product_id} and sort_order < ${img.sort_order} order by sort_order desc limit 1`
    : await sql`select id, sort_order from product_images where product_id = ${img.product_id} and sort_order > ${img.sort_order} order by sort_order asc limit 1`;
  if (!other) return;
  await sql.begin(async (tx) => { await tx`update product_images set sort_order = ${other.sort_order} where id = ${id}`; await tx`update product_images set sort_order = ${img.sort_order} where id = ${other.id}`; });
  revalidatePath(`/admin/products/${img.product_id}`);
}

// ─── Orders ─────────────────────────────────────────────────────────
export async function updateOrderStatusAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireStaff();
  const parsed = z.object({ order_id: z.string().uuid(), status: z.string(), note: z.string().max(500).optional(), courier: z.string().max(60).optional(), tracking: z.string().max(80).optional() }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Invalid request." };
  const d = parsed.data;
  try { await updateOrderStatus(d.order_id, d.status, user.id, { note: d.note, courier: d.courier, tracking: d.tracking, restock: bool(fd.get("restock")) }); }
  catch (e) { return { error: e instanceof OrderError ? e.message : "Couldn't update the order." }; }
  await audit(user.id, "order.status", "order", d.order_id, { status: d.status });
  revalidatePath(`/admin/orders/${d.order_id}`);
  return { ok: true, message: "Order updated." };
}

export async function verifyPaymentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireStaff();
  const orderId = z.string().uuid().parse(fd.get("order_id"));
  const [p] = await sql`select * from payments where order_id = ${orderId} order by created_at desc limit 1`;
  if (!p) return { error: "No payment record." };
  if (p.provider === "sslcommerz") {
    const valId = String(fd.get("val_id") || p.val_id || "");
    if (!valId) return { error: "Enter the SSLCommerz val_id from the merchant panel to verify." };
    const r = await verifySslczPayment(p.tran_id, valId, "manual_verify");
    await audit(user.id, "payment.verify", "order", orderId, { ok: r.ok });
    revalidatePath(`/admin/orders/${orderId}`);
    return r.ok ? { ok: true, message: "Payment verified with SSLCommerz." } : { error: `Gateway did not confirm this payment (${"reason" in r ? r.reason : ""}).` };
  }
  // COD: record cash received
  await sql.begin(async (tx) => {
    await tx`update payments set status = 'paid', verified_at = now() where id = ${p.id}`;
    await tx`update orders set payment_status = 'paid' where id = ${orderId}`;
    await tx`insert into payment_transactions (payment_id, event, verified, payload) values (${p.id}, 'manual_verify', true, ${sql.json({ by: user.email, note: "Cash received" })})`;
  });
  await audit(user.id, "payment.cod_received", "order", orderId);
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: true, message: "Cash payment recorded." };
}

export async function processRefundAction(refundId: string, status: "approved" | "rejected" | "processed") {
  const user = await requireAdmin();
  const [r] = await sql`update refunds set status = ${status}, actor_id = ${user.id} where id = ${refundId} returning order_id, amount`;
  if (r && status === "processed") {
    await sql`update orders set payment_status = 'refunded' where id = ${r.order_id}`;
    await sql`update payments set status = 'refunded' where order_id = ${r.order_id} and status = 'paid'`;
  }
  await audit(user.id, `refund.${status}`, "order", r?.order_id, { amount: r?.amount });
  revalidatePath(`/admin/orders/${r?.order_id}`);
}

// ─── Custom requests, appointments, support, reviews ────────────────
export async function updateCustomRequestAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireStaff();
  const parsed = z.object({ id: z.string().uuid(), status: z.enum(["new", "reviewing", "quoted", "accepted", "in_production", "completed", "declined", "cancelled"]), quoted_amount: optMoney, admin_response: z.string().max(3000).optional(), notify: z.string().optional() }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const [r] = await sql`update custom_orders set status = ${d.status}, quoted_amount = ${d.quoted_amount}, admin_response = ${d.admin_response || null} where id = ${d.id} returning *`;
  if (d.notify === "on") {
    await sendEmail(r.email, `Your ASMÉ design request ${r.request_number}`, emailLayout("An update from our atelier", `<p>Dear ${r.full_name},</p><p>Status: <b>${d.status.replace("_", " ")}</b>${d.quoted_amount ? ` · Quotation: <b>৳${d.quoted_amount.toLocaleString("en-IN")}</b>` : ""}</p>${d.admin_response ? `<p>${d.admin_response.replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>` : ""}`));
    if (r.user_id) await sql`insert into notifications (user_id, title, body, link) values (${r.user_id}, ${`Design request ${r.request_number}`}, ${d.admin_response?.slice(0, 200) || `Status: ${d.status}`}, '/account/requests')`;
  }
  await audit(user.id, "custom_order.update", "custom_order", d.id, { status: d.status, quote: d.quoted_amount });
  revalidatePath(`/admin/requests/${d.id}`);
  return { ok: true, message: d.notify === "on" ? "Saved and customer notified." : "Saved." };
}

export async function updateAppointmentAction(fd: FormData) {
  const user = await requireStaff();
  const d = z.object({ id: z.string().uuid(), status: z.enum(["requested", "confirmed", "completed", "cancelled", "no_show"]), admin_note: z.string().max(500).optional() }).parse(Object.fromEntries(fd));
  const [a] = await sql`update appointments set status = ${d.status}, admin_note = ${d.admin_note || null} where id = ${d.id} returning *`;
  if (d.status === "confirmed") await sendEmail(a.email, "Your ASMÉ appointment is confirmed", emailLayout("See you soon", `<p>Your ${a.appointment_type.replace(/_/g, " ")} is confirmed for ${new Date(a.preferred_date).toDateString()}, ${a.preferred_slot} (${a.mode === "video_call" ? "video call — we'll send the link" : "at our boutique"}).</p>`));
  if (a.user_id) await sql`insert into notifications (user_id, title, body, link) values (${a.user_id}, 'Appointment update', ${`Your appointment is ${d.status}.`}, '/account/appointments')`;
  await audit(user.id, "appointment.update", "appointment", d.id, { status: d.status });
  revalidatePath("/admin/appointments");
}

export async function replySupportAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireStaff();
  const d = z.object({ id: z.string().uuid(), reply: z.string().trim().min(2).max(4000) }).safeParse(Object.fromEntries(fd));
  if (!d.success) return { error: "Write a reply first." };
  const [m] = await sql`update support_messages set admin_reply = ${d.data.reply}, status = 'replied' where id = ${d.data.id} returning *`;
  await sendEmail(m.email, `Re: ${m.subject}`, emailLayout("A reply from ASMÉ COUTURE", `<p>${d.data.reply.replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p><hr><p style="color:#888">You wrote: ${m.message.replace(/</g, "&lt;")}</p>`));
  await audit(user.id, "support.reply", "support_message", m.id);
  revalidatePath("/admin/support");
  return { ok: true, message: "Reply sent." };
}
export async function closeSupportAction(id: string) { await requireStaff(); await sql`update support_messages set status = 'closed' where id = ${id}`; revalidatePath("/admin/support"); }

export async function moderateReviewAction(id: string, status: "approved" | "rejected") {
  const user = await requireStaff();
  await sql`update reviews set status = ${status} where id = ${id}`;
  await audit(user.id, `review.${status}`, "review", id);
  revalidatePath("/admin/reviews"); revalidatePath("/", "layout");
}

// ─── Coupons ────────────────────────────────────────────────────────
export async function saveCouponAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAdmin();
  const parsed = z.object({
    id: z.string().uuid().optional().or(z.literal("")), code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,32}$/, "3–32 letters/numbers"), description: z.string().max(200).optional(),
    discount_type: z.enum(["percent", "fixed", "free_delivery"]), value: z.coerce.number().min(0).max(1_000_000), min_order_amount: z.coerce.number().min(0).default(0),
    max_discount: optMoney, usage_limit: optMoney, per_user_limit: optMoney, starts_at: z.string().optional(), ends_at: z.string().optional(), members_only_tier: z.enum(["", "gold", "platinum", "elite"]).optional(),
  }).refine((d) => d.discount_type !== "percent" || (d.value > 0 && d.value <= 90), { message: "Percent must be 1–90", path: ["value"] }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data, active = bool(fd.get("is_active"));
  const vals = [d.code, d.description || null, d.discount_type, d.value, d.min_order_amount, d.max_discount, d.usage_limit, d.per_user_limit, d.starts_at || null, d.ends_at || null, d.members_only_tier || null, active] as const;
  try {
    if (d.id) await sql`update coupons set code=${vals[0]}, description=${vals[1]}, discount_type=${vals[2]}, value=${vals[3]}, min_order_amount=${vals[4]}, max_discount=${vals[5]}, usage_limit=${vals[6]}, per_user_limit=${vals[7]}, starts_at=${vals[8]}, ends_at=${vals[9]}, members_only_tier=${vals[10]}, is_active=${vals[11]} where id=${d.id}`;
    else await sql`insert into coupons (code, description, discount_type, value, min_order_amount, max_discount, usage_limit, per_user_limit, starts_at, ends_at, members_only_tier, is_active) values (${vals[0]}, ${vals[1]}, ${vals[2]}, ${vals[3]}, ${vals[4]}, ${vals[5]}, ${vals[6]}, ${vals[7]}, ${vals[8]}, ${vals[9]}, ${vals[10]}, ${vals[11]})`;
  } catch (e: any) { if (e?.code === "23505") return { fieldErrors: { code: "Code already exists" } }; if (e?.code === "23514") return { error: "Check dates and values." }; throw e; }
  await audit(user.id, d.id ? "coupon.update" : "coupon.create", "coupon", d.id || d.code);
  revalidatePath("/admin/coupons");
  return { ok: true, message: "Coupon saved." };
}

// ─── Content ────────────────────────────────────────────────────────
export async function savePostAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAdmin();
  const parsed = z.object({ id: z.string().uuid().optional().or(z.literal("")), slug, title: z.string().trim().min(3).max(160), excerpt: z.string().max(300).optional(), body: z.string().min(10), section: z.enum(["journal", "lookbook", "care", "bridal", "fabric"]), author: z.string().max(80).default("ASMÉ Atelier"), status: z.enum(["draft", "published"]), cover_url: z.string().max(500).optional() }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  let cover = d.cover_url || null;
  const f = fd.get("cover_file");
  if (f instanceof File && f.size > 0) { try { cover = await storeUpload(f, "content"); } catch (e) { return { fieldErrors: { cover_file: (e as Error).message } }; } }
  let id = d.id;
  try {
    if (id) await sql`update blog_posts set slug=${d.slug}, title=${d.title}, excerpt=${d.excerpt || null}, body=${d.body}, section=${d.section}, author=${d.author}, status=${d.status}, cover_url=${cover}, published_at = case when ${d.status} = 'published' and published_at is null then now() else published_at end where id=${id}`;
    else [{ id }] = await sql`insert into blog_posts (slug, title, excerpt, body, section, author, status, cover_url, published_at) values (${d.slug}, ${d.title}, ${d.excerpt || null}, ${d.body}, ${d.section}, ${d.author}, ${d.status}, ${cover}, ${d.status === "published" ? new Date() : null}) returning id`;
  } catch (e: any) { if (e?.code === "23505") return { fieldErrors: { slug: "Slug already used" } }; throw e; }
  await audit(user.id, "post.save", "blog_post", id!, { status: d.status });
  revalidatePath("/journal"); revalidatePath("/");
  if (!d.id) redirect(`/admin/journal/${id}`);
  return { ok: true, message: "Saved." };
}
export async function deletePostAction(id: string) { const u = await requireAdmin(); await sql`delete from blog_posts where id = ${id}`; await audit(u.id, "post.delete", "blog_post", id); redirect("/admin/journal"); }

export async function saveSettingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAdmin();
  const key = z.enum(["hero", "announcement", "about", "contact", "social", "delivery", "loyalty", "returns"]).parse(fd.get("key"));
  let value: unknown;
  try { value = JSON.parse(String(fd.get("value"))); } catch { return { error: "That isn't valid JSON." }; }
  const shapes: Record<string, z.ZodTypeAny> = {
    hero: z.object({ eyebrow: z.string(), headline: z.string().min(3), subhead: z.string(), cta_primary: z.object({ label: z.string(), href: z.string().startsWith("/") }), cta_secondary: z.object({ label: z.string(), href: z.string().startsWith("/") }) }),
    announcement: z.object({ enabled: z.boolean(), text: z.string().max(160) }),
    about: z.object({ intro: z.string(), philosophy: z.string(), craft: z.string(), values: z.array(z.string()).max(8) }),
    contact: z.object({ phone: z.string(), email: z.string().email(), whatsapp: z.string().regex(/^\d{8,15}$/), address: z.string(), hours: z.string() }),
    social: z.object({ instagram: z.string(), facebook: z.string(), youtube: z.string() }),
    delivery: z.object({ inside_dhaka: z.number().min(0), outside_dhaka: z.number().min(0), express_inside_dhaka: z.number().min(0), express_available_outside: z.boolean(), pickup_available: z.boolean(), free_over: z.number().min(0).nullable() }),
    loyalty: z.object({ points_per_100_bdt: z.number().min(0), bdt_per_point: z.number().min(0), birthday_bonus: z.number().int().min(0), tiers: z.array(z.object({ code: z.enum(["classic", "gold", "platinum", "elite"]), name: z.string(), min_spend: z.number().min(0), multiplier: z.number().min(0), perks: z.array(z.string()) })).min(1) }),
    returns: z.object({ window_days: z.number().int().min(0), policy: z.string() }),
  };
  const check = shapes[key].safeParse(value);
  if (!check.success) return { error: `Invalid ${key} settings: ${check.error.issues[0].path.join(".")} — ${check.error.issues[0].message}` };
  await sql`insert into store_settings (key, value, updated_at) values (${key}, ${sql.json(check.data as never)}, now()) on conflict (key) do update set value = excluded.value, updated_at = now()`;
  await audit(user.id, "settings.update", "store_settings", key);
  revalidatePath("/", "layout");
  return { ok: true, message: `${key} saved.` };
}

export async function saveTaxonomyAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAdmin();
  const table = fd.get("table") === "collections" ? "collections" : "categories";
  const parsed = z.object({ id: z.string().uuid().optional().or(z.literal("")), slug, name: z.string().trim().min(2).max(80), name_bn: z.string().max(80).optional(), tagline: z.string().max(160).optional(), description: z.string().max(2000).optional(), sort_order: z.coerce.number().int().default(0) }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data, active = bool(fd.get("is_active"));
  let image: string | null = (fd.get("image_url") as string) || null;
  const f = fd.get("image_file");
  if (f instanceof File && f.size > 0) { try { image = await storeUpload(f, "content"); } catch (e) { return { error: (e as Error).message }; } }
  try {
    if (d.id) await sql`update ${sql(table)} set slug=${d.slug}, name=${d.name}, name_bn=${d.name_bn || null}, tagline=${d.tagline || null}, description=${d.description || null}, sort_order=${d.sort_order}, is_active=${active}, image_url=${image} where id=${d.id}`;
    else await sql`insert into ${sql(table)} (slug, name, name_bn, tagline, description, sort_order, is_active, image_url) values (${d.slug}, ${d.name}, ${d.name_bn || null}, ${d.tagline || null}, ${d.description || null}, ${d.sort_order}, ${active}, ${image})`;
  } catch (e: any) { if (e?.code === "23505") return { fieldErrors: { slug: "Slug already used" } }; throw e; }
  await audit(user.id, `${table}.save`, table, d.id || d.slug);
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved." };
}

// ─── Customers ──────────────────────────────────────────────────────
export async function updateCustomerAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const d = z.object({ id: z.string().uuid(), role: z.enum(["customer", "staff", "admin"]), points_change: z.coerce.number().int().optional(), points_note: z.string().max(200).optional() }).parse(Object.fromEntries(fd));
  const active = bool(fd.get("is_active"));
  if (d.id === admin.id && (d.role !== "admin" || !active)) return { error: "You can't remove your own admin access." };
  await sql.begin(async (tx) => {
    await tx`update users set role = ${d.role}, is_active = ${active} where id = ${d.id}`;
    if (!active) await tx`delete from sessions where user_id = ${d.id}`;
    if (d.points_change) {
      const r = await tx`update profiles set loyalty_points = loyalty_points + ${d.points_change} where user_id = ${d.id} and loyalty_points + ${d.points_change} >= 0 returning user_id`;
      if (r.length) await tx`insert into loyalty_transactions (user_id, points, reason, note) values (${d.id}, ${d.points_change}, ${d.points_change > 0 ? "bonus" : "adjustment"}, ${d.points_note || "Adjusted by ASMÉ"})`;
    }
  });
  await audit(admin.id, "customer.update", "user", d.id, { role: d.role, active, points: d.points_change });
  revalidatePath(`/admin/customers/${d.id}`);
  return { ok: true, message: "Customer updated." };
}
